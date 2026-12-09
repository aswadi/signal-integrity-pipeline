import {
  endpointPorts,
  type SimulationPcbDriverReceiverChannel,
  type SourcePortId,
} from "../../board"
import type { DiagnosticSubject } from "../../kernel"
import type { Channel, Contact } from "../../model"
import { fail } from "../diagnostics"
import { listDifferentialContacts } from "../differential-contacts"
import { connectTraces } from "../trace-connections"
import type { CircuitNodes, SpiceNodeName } from "../types"
import { failShortedTrace } from "./fail-shorted-trace"
import { findConnectionBridges } from "./find-connection-bridges"
import { findReceiverPath } from "./find-receiver-path"
import {
  type ConnectedGroups,
  groupConnectedVertices,
} from "./group-connected-vertices"
import type { ReceiverGraphs } from "./receiver-graphs"
import { validateChannelBridge } from "./validate-channel-bridge"

/** Source-port IDs along a differential leg. */
type DifferentialLegSourcePortIds = SourcePortId[]

/** Include the physical contacts of each graph path on one differential leg. */
function getDifferentialLegPorts({
  sourcePortIds,
  graphs,
}: {
  sourcePortIds: SourcePortId[]
  graphs: ReceiverGraphs
}): DifferentialLegSourcePortIds {
  const [fromSourcePortId, ...receiverSourcePortIds] = sourcePortIds
  return [
    ...new Set([
      ...sourcePortIds,
      ...receiverSourcePortIds.flatMap((toSourcePortId) =>
        (
          findReceiverPath({
            graphs,
            fromSourcePortId,
            toSourcePortId,
            allowUnroutedTraces: true,
          }) ?? []
        ).flatMap(({ fromSourcePortId, toSourcePortId }) => [
          fromSourcePortId,
          toSourcePortId,
        ]),
      ),
    ]),
  ]
}

/** SPICE nodes grouped by connectivity through traces. */
type SpiceNodeGroups = ConnectedGroups<SpiceNodeName>

/** Attach physical evidence without changing the diagnostic's error message. */
function getRecordSubjects(recordIds: readonly string[]): DiagnosticSubject[] {
  return [...new Set(recordIds)].map((id) => ({ kind: "record", id }))
}

/** Validate the physical contacts and routed interiors of both differential legs. */
function validateDifferentialLegs({
  channels,
  node,
  legGroups,
  graphs,
}: {
  channels: readonly SimulationPcbDriverReceiverChannel[]
  node: CircuitNodes["node"]
  legGroups: SpiceNodeGroups
  graphs: ReceiverGraphs
}): void {
  const contacts = listDifferentialContacts(channels)
  for (const {
    name,
    positiveSourcePortIds,
    negativeSourcePortIds,
  } of contacts) {
    const positivePorts = getDifferentialLegPorts({
      sourcePortIds: positiveSourcePortIds,
      graphs,
    })
    const negativePorts = getDifferentialLegPorts({
      sourcePortIds: negativeSourcePortIds,
      graphs,
    })
    const groundedSourcePortId = [...positivePorts, ...negativePorts].find(
      (sourcePortId) => node(sourcePortId) === "0",
    )
    if (groundedSourcePortId !== undefined)
      fail(
        "channel_short",
        `${name}: contact ${groundedSourcePortId} is shorted to ground`,
        { subjects: getRecordSubjects([groundedSourcePortId]) },
      )
    const positiveGroups = new Map<SpiceNodeName, SourcePortId>()
    const positiveNodes = new Map<SpiceNodeName, SourcePortId>()
    for (const sourcePortId of positivePorts) {
      const spiceNode = node(sourcePortId)
      const spiceGroup = legGroups.get(spiceNode) ?? spiceNode
      if (!positiveNodes.has(spiceNode))
        positiveNodes.set(spiceNode, sourcePortId)
      if (!positiveGroups.has(spiceGroup))
        positiveGroups.set(spiceGroup, sourcePortId)
    }
    // Prefer an exact ideal contact so a driver short does not name a remote receiver.
    for (const negativeSourcePortId of negativePorts) {
      const positiveSourcePortId = positiveNodes.get(node(negativeSourcePortId))
      if (positiveSourcePortId !== undefined)
        fail(
          "channel_short",
          `${name}: negative contact ${negativeSourcePortId} is shorted to ${positiveSourcePortId}`,
          {
            subjects: getRecordSubjects([
              negativeSourcePortId,
              positiveSourcePortId,
            ]),
          },
        )
    }
    for (const negativeSourcePortId of negativePorts) {
      const spiceNode = node(negativeSourcePortId)
      const spiceGroup = legGroups.get(spiceNode) ?? spiceNode
      const positiveSourcePortId = positiveGroups.get(spiceGroup)
      if (positiveSourcePortId !== undefined)
        fail(
          "channel_short",
          `${name}: negative contact ${negativeSourcePortId} is shorted to ${positiveSourcePortId} through routed traces`,
          {
            subjects: getRecordSubjects([
              negativeSourcePortId,
              positiveSourcePortId,
            ]),
          },
        )
    }
  }
}

/** Validate receiver paths separately from their constituent physical traces. */
function validateReceiverPaths({
  receiverPaths,
  node,
}: {
  receiverPaths: readonly Channel[]
  node: CircuitNodes["node"]
}): void {
  for (const {
    channelName,
    fromSourcePortId,
    toSourcePortId,
    sourceTraceId,
    sourceTraceIds,
  } of receiverPaths) {
    const fromSpiceNode = node(fromSourcePortId)
    const toSpiceNode = node(toSourcePortId)
    const traces = sourceTraceIds ?? [sourceTraceId]
    const path = traces.join(", ")
    if (fromSpiceNode === "0" || toSpiceNode === "0")
      fail(
        "channel_short",
        `${channelName}: endpoints ${fromSourcePortId} and ${toSourcePortId} include a ground contact on routed path ${path}`,
        {
          subjects: getRecordSubjects([
            fromSourcePortId,
            toSourcePortId,
            ...traces,
          ]),
        },
      )
    if (fromSpiceNode === toSpiceNode)
      fail(
        "channel_short",
        `${channelName}: endpoints ${fromSourcePortId} and ${toSourcePortId} share an ideal group across routed path ${path}`,
        {
          subjects: getRecordSubjects([
            fromSourcePortId,
            toSourcePortId,
            ...traces,
          ]),
        },
      )
  }
}

/** Check declared signal contacts even when a channel has no routed traces. */
function validateSingleEndedGround({
  channels,
  node,
}: {
  channels: readonly SimulationPcbDriverReceiverChannel[]
  node: CircuitNodes["node"]
}): void {
  for (const { name, driver, receivers } of channels) {
    if (!("source_port_id" in driver)) continue
    const groundedSourcePortId = [
      driver.source_port_id,
      ...receivers.flatMap(endpointPorts),
    ].find((sourcePortId) => node(sourcePortId) === "0")
    if (groundedSourcePortId !== undefined)
      fail(
        "channel_short",
        `${name}: contact ${groundedSourcePortId} is shorted to ground`,
        { subjects: getRecordSubjects([groundedSourcePortId]) },
      )
  }
}

/** Reject grounded traces and traces with shorted contacts. */
function validateTraceContacts({
  traceContacts,
  node,
  hasImplicitTraceContacts,
}: {
  traceContacts: readonly Contact[]
  node: CircuitNodes["node"]
  hasImplicitTraceContacts: boolean
}): void {
  for (const contacts of traceContacts) {
    const fromSpiceNode = node(contacts.fromSourcePortId)
    const toSpiceNode = node(contacts.toSourcePortId)
    if (
      fromSpiceNode === toSpiceNode ||
      fromSpiceNode === "0" ||
      toSpiceNode === "0"
    ) {
      if (hasImplicitTraceContacts)
        fail(
          "channel_short",
          "Extracted endpoints are shorted by another ideal source trace or reference",
        )
      failShortedTrace({
        contacts,
        reason: "share an ideal group or are bound to ground",
      })
    }
  }
}

/** Validate trace contacts, receiver paths and passive boundaries. */
/** @internal */
export function validateRoutedNodes({
  traceContacts,
  receiverPaths,
  graphs,
  channels,
  node,
  hasImplicitTraceContacts,
}: {
  traceContacts: readonly Contact[]
  receiverPaths: readonly Channel[]
  graphs: ReceiverGraphs
  channels: readonly SimulationPcbDriverReceiverChannel[]
  node: CircuitNodes["node"]
  hasImplicitTraceContacts: boolean
}): void {
  validateTraceContacts({ traceContacts, node, hasImplicitTraceContacts })
  const connections = connectTraces({ traceContacts, getVertexId: node })
  const legGroups = groupConnectedVertices(
    connections.map(({ fromVertexId, toVertexId }) => [
      fromVertexId,
      toVertexId,
    ]),
  )
  validateDifferentialLegs({ channels, node, legGroups, graphs })
  validateReceiverPaths({ receiverPaths, node })
  validateSingleEndedGround({ channels, node })
  const bridges = findConnectionBridges(graphs.ideal)
  const connection = graphs.channelConnections.find(
    (edge) => !bridges.has(edge),
  )
  if (connection)
    validateChannelBridge({
      graph: graphs.ideal,
      physicalGraph: graphs.physical,
      connection,
    })
}
