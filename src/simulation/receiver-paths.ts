import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import {
  type CircuitJson,
  crossesDifferentialLegs,
  endpointPorts,
  getSourcePortConnectivityMapFromCircuitJson,
  type PassiveBridge,
  passiveBridges,
  type SimulationPcbDriverReceiverChannel,
  type SourcePortId,
  selectPort,
} from "../board"
import type { Contact, Modeling } from "../model"
import { buildConnectionGraph } from "./connections/build-connection-graph"
import type { Connection } from "./connections/connection"
import type { ConnectionGraph } from "./connections/connection-graph"
import { findConnectionPath } from "./connections/find-connection-path"
import { getIdealGroupId } from "./connections/get-ideal-group-id"
import { groupConnectedVertices } from "./connections/group-connected-vertices"
import type { IdealGroups } from "./connections/ideal-groups"
import type { ReceiverConnection } from "./connections/receiver-connection"
import type { ReceiverGraphs } from "./connections/receiver-graphs"
import { resolveDifferentialGroups } from "./connections/resolve-differential-groups"
import type { SourceContactId } from "./connections/source-contact-id"
import type { ChannelSegment } from "./connections/validate-channel-bridge"
import { listDifferentialContacts } from "./differential-contacts"
import { resolveIdealConnectivity } from "./ideal-connectivity"
import { selectedPassiveShorts } from "./netlist/selected-passive-shorts"
import { collectSignalRailIds } from "./signal-rails"
import { connectTraces } from "./trace-connections"

/** Retain the physical contacts when projecting an edge onto ideal groups. */
function projectReceiverConnection({
  evidence,
  groups,
}: {
  evidence: ChannelSegment
  groups: IdealGroups
}): ReceiverConnection {
  const { fromSourcePortId, toSourcePortId } = evidence
  return {
    fromVertexId: getIdealGroupId({ groups, sourcePortId: fromSourcePortId }),
    toVertexId: getIdealGroupId({ groups, sourcePortId: toSourcePortId }),
    evidence,
  }
}

/** A raw wire or passive edge used to distinguish a shorted series path from a termination. */
type WireOrPassive = Connection<SourceContactId, PassiveBridge | null>

/** Find series bridge evidence without traversing the opposite leg's wire backbone. */
function findLegSeriesBridges({
  sourcePortIds,
  oppositeSourcePortIds,
  wireGraph,
  connections,
}: {
  sourcePortIds: readonly SourcePortId[]
  oppositeSourcePortIds: readonly SourcePortId[]
  wireGraph: ConnectionGraph<SourceContactId, PassiveBridge | null>
  connections: readonly WireOrPassive[]
}): ReadonlySet<PassiveBridge> {
  const [oppositeDriver, ...oppositeReceivers] = oppositeSourcePortIds
  const oppositeWires = new Set(
    oppositeReceivers.flatMap(
      (toVertexId) =>
        findConnectionPath({
          graph: wireGraph,
          fromVertexId: oppositeDriver,
          toVertexId,
        }) ?? [],
    ),
  )
  const oppositePorts = new Set<SourceContactId>(oppositeSourcePortIds)
  const graph = buildConnectionGraph(
    connections.filter(
      (connection) =>
        !oppositePorts.has(connection.fromVertexId) &&
        !oppositePorts.has(connection.toVertexId) &&
        !oppositeWires.has(connection),
    ),
  )
  const [fromVertexId, ...receivers] = sourcePortIds
  return new Set(
    receivers.flatMap((toVertexId) =>
      (findConnectionPath({ graph, fromVertexId, toVertexId }) ?? []).flatMap(
        ({ evidence }) => {
          if (evidence) return [evidence]
          return []
        },
      ),
    ),
  )
}

/** Exclude terminations across combined wire groups and retain genuine shorted series paths. */
function filterReceiverSeriesBridges({
  bridges,
  channels,
  wires,
}: {
  bridges: readonly PassiveBridge[]
  channels: readonly SimulationPcbDriverReceiverChannel[]
  wires: SourceContactId[][]
}): PassiveBridge[] {
  const contacts = listDifferentialContacts(channels)
  if (!contacts.length) return [...bridges]
  const groups = groupConnectedVertices(wires)
  const differential = resolveDifferentialGroups({ contacts, groups })
  const wireConnections = wires.flatMap(([fromVertexId, ...toVertexIds]) =>
    toVertexIds.map(
      (toVertexId): WireOrPassive => ({
        fromVertexId,
        toVertexId,
        evidence: null,
      }),
    ),
  )
  const wireGraph = buildConnectionGraph(wireConnections)
  const connections = [
    ...wireConnections,
    ...bridges.map(
      (bridge): WireOrPassive => ({
        fromVertexId: bridge[0],
        toVertexId: bridge[1],
        evidence: bridge,
      }),
    ),
  ]
  const terminations = new Set<PassiveBridge>()
  for (const [
    index,
    { positiveSourcePortIds, negativeSourcePortIds },
  ] of contacts.entries()) {
    const crossing = bridges.filter(([fromSourcePortId, toSourcePortId]) => {
      const from = getIdealGroupId({ groups, sourcePortId: fromSourcePortId })
      const to = getIdealGroupId({ groups, sourcePortId: toSourcePortId })
      return (
        from !== to &&
        crossesDifferentialLegs({
          from,
          to,
          differential: [differential[index]],
        })
      )
    })
    if (!crossing.length) continue
    const positiveSeries = findLegSeriesBridges({
      sourcePortIds: positiveSourcePortIds,
      oppositeSourcePortIds: negativeSourcePortIds,
      wireGraph,
      connections,
    })
    const negativeSeries = findLegSeriesBridges({
      sourcePortIds: negativeSourcePortIds,
      oppositeSourcePortIds: positiveSourcePortIds,
      wireGraph,
      connections,
    })
    for (const bridge of crossing)
      if (!positiveSeries.has(bridge) && !negativeSeries.has(bridge))
        terminations.add(bridge)
  }
  return bridges.filter((bridge) => !terminations.has(bridge))
}

/** Include passive segments only in components with a channel trace or a declared signal contact. */
function selectChannelConnections({
  idealConnections,
  channels,
  groups,
}: {
  idealConnections: readonly ReceiverConnection[]
  channels: readonly SimulationPcbDriverReceiverChannel[]
  groups: IdealGroups
}): ReceiverConnection[] {
  const networks = groupConnectedVertices(
    idealConnections.map(({ fromVertexId, toVertexId }) => [
      fromVertexId,
      toVertexId,
    ]),
  )
  const signalGroups = channels.flatMap(({ driver, receivers }) =>
    [driver, ...receivers]
      .flatMap(endpointPorts)
      .map((sourcePortId) => getIdealGroupId({ groups, sourcePortId })),
  )
  const channelNetworks = new Set(
    [
      ...signalGroups,
      ...idealConnections
        .filter(({ evidence }) => evidence.sourceTraceId !== undefined)
        .map(({ fromVertexId }) => fromVertexId),
    ].map((idealGroupId) => networks.get(idealGroupId)),
  )
  return idealConnections.filter(({ fromVertexId }) =>
    channelNetworks.has(networks.get(fromVertexId)),
  )
}

/** Resolve ideal groups and index the same series connections for channel planning and binding. */
export function buildReceiverGraphs({
  db,
  circuit,
  groundSourcePortId,
  modeling,
  traceContacts,
  channels,
}: {
  db: CircuitJsonUtilObjects
  circuit: CircuitJson
  groundSourcePortId: SourcePortId
  modeling: Modeling
  traceContacts: readonly Contact[]
  channels: readonly SimulationPcbDriverReceiverChannel[]
}): ReceiverGraphs {
  const passiveShorts = selectedPassiveShorts({ db, modeling })
  const idealConnectivity = resolveIdealConnectivity({
    db,
    traceContacts,
    passiveShorts,
  })
  const physicalTraceConnections = connectTraces({
    traceContacts,
    getVertexId: (sourcePortId) => sourcePortId,
  })
  const referenceSourcePortIds = (modeling.supplies ?? []).flatMap(
    ({ positive, negative }) =>
      [positive, negative].map(
        (selector) => selectPort({ circuit, selector }).source_port_id,
      ),
  )
  const rails = collectSignalRailIds({
    db,
    connectivity: getSourcePortConnectivityMapFromCircuitJson(circuit),
    referenceSourcePortIds: [groundSourcePortId, ...referenceSourcePortIds],
  })
  const seriesBridges = filterReceiverSeriesBridges({
    bridges: passiveBridges({ circuit, excluded: rails }),
    channels,
    wires: [
      ...idealConnectivity.wireConnections,
      ...physicalTraceConnections.map(({ fromVertexId, toVertexId }) => [
        fromVertexId,
        toVertexId,
      ]),
    ],
  })
  const physical: ReceiverConnection[] = [
    ...physicalTraceConnections,
    ...seriesBridges.map(([fromSourcePortId, toSourcePortId]) => ({
      fromVertexId: fromSourcePortId,
      toVertexId: toSourcePortId,
      evidence: { fromSourcePortId, toSourcePortId },
    })),
  ]
  // Keep the physical jumper in receiver paths, but omit its collapsed edge.
  const shortPorts = new Set(passiveShorts.flat())
  const idealConnections = physical
    .filter(
      ({ evidence }) =>
        evidence.sourceTraceId !== undefined ||
        !shortPorts.has(evidence.fromSourcePortId),
    )
    .map(({ evidence }) =>
      projectReceiverConnection({ evidence, groups: idealConnectivity.groups }),
    )
  return {
    ...idealConnectivity,
    physical: buildConnectionGraph(physical),
    ideal: buildConnectionGraph(idealConnections),
    channelConnections: selectChannelConnections({
      idealConnections,
      channels,
      groups: idealConnectivity.groups,
    }),
  }
}
