import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { SourcePortId } from "../../board"
import { fail } from "../diagnostics"
import type { IdealConnectivity } from "../ideal-connectivity"
import type { CircuitNodes, SpiceNodeName } from "../types"
import { getIdealGroupId } from "./get-ideal-group-id"
import type { ReceiverGraphs } from "./receiver-graphs"
import type { SourceContactId } from "./source-contact-id"

/** Create a source ID lookup over the resolved SPICE node names. */
function createCircuitNodeLookup({
  spiceNodeNamesBySourceContactId,
  splitNets,
}: {
  spiceNodeNamesBySourceContactId: CircuitNodes["mapping"]
  splitNets: IdealConnectivity["splitNets"]
}): CircuitNodes["node"] {
  /** Resolve one physical source port or named net. */
  return function node(sourceContactId: SourceContactId): SpiceNodeName {
    if (splitNets.has(sourceContactId))
      fail(
        "channel_net",
        `${sourceContactId}: extracted channel spans distinct endpoint nodes; select a physical port instead of the net`,
      )
    if (!Object.hasOwn(spiceNodeNamesBySourceContactId, sourceContactId))
      fail("simulation_reference", `Unknown source port/net ${sourceContactId}`)
    return spiceNodeNamesBySourceContactId[sourceContactId]
  }
}

/** Number one SPICE node per ideal group in source port order. */
/** @internal */
export function numberCircuitNodes({
  db,
  graphs,
  groundSourcePortId,
}: {
  db: CircuitJsonUtilObjects
  graphs: ReceiverGraphs
  groundSourcePortId: SourcePortId
}): CircuitNodes {
  const { groups, splitNets } = graphs
  const spiceNodeNamesByIdealGroupId = new Map([
    [getIdealGroupId({ groups, sourcePortId: groundSourcePortId }), "0"],
  ])
  const sourceContactIds = new Set([
    ...db.source_port.list().map((port) => port.source_port_id),
    ...db.source_net.list().map((net) => net.source_net_id),
    ...groups.keys(),
  ])
  const spiceNodeNamesBySourceContactId = Object.freeze(
    Object.fromEntries(
      [...sourceContactIds].flatMap((sourceContactId) => {
        if (splitNets.has(sourceContactId)) return []
        const idealGroupId = groups.get(sourceContactId) ?? sourceContactId
        const spiceNodeName =
          spiceNodeNamesByIdealGroupId.get(idealGroupId) ??
          `n${spiceNodeNamesByIdealGroupId.size}`
        spiceNodeNamesByIdealGroupId.set(idealGroupId, spiceNodeName)
        return [[sourceContactId, spiceNodeName]]
      }),
    ),
  )
  return {
    node: createCircuitNodeLookup({
      spiceNodeNamesBySourceContactId,
      splitNets,
    }),
    groundSourcePortId,
    mapping: spiceNodeNamesBySourceContactId,
  }
}
