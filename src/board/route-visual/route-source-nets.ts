import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import { getSourcePortConnectivityMapFromCircuitJson } from "../connectivity"
import { sourceNetMembers } from "../connectivity/source-net-members"
import type {
  PcbTraceId,
  SourceNetId,
  SourcePortId,
  SourceTraceId,
} from "../ids"
import type { RouteSourceNet } from "./route-source-net"

/** Group traces by their source connectivity in first PCB trace order. */
/** @internal */
export function routeSourceNets({
  db,
  traces,
}: {
  db: CircuitJsonUtilObjects
  traces: ReadonlySet<PcbTraceId>
}): RouteSourceNet[] {
  const connectivity = getSourcePortConnectivityMapFromCircuitJson(db.toArray())
  const nets = new Map<
    SourcePortId | SourceNetId | SourceTraceId,
    RouteSourceNet
  >()
  const sourceTraces = new Map(
    db.source_trace.list().map((trace) => [trace.source_trace_id, trace]),
  )
  const visited = new Set<SourceTraceId>()
  for (const pcbTrace of db.pcb_trace.list()) {
    const id = pcbTrace.source_trace_id
    if (
      !traces.has(pcbTrace.pcb_trace_id) ||
      id === undefined ||
      visited.has(id)
    )
      continue
    visited.add(id)
    const source = sourceTraces.get(id)
    const port = source?.connected_source_port_ids[0]
    const sourceNet = source?.connected_source_net_ids?.[0]
    let seed = id
    if (port !== undefined) seed = port
    else if (sourceNet !== undefined) seed = sourceNet
    const existing = nets.get(seed)
    if (existing !== undefined) {
      existing.sources.push(id)
      continue
    }
    const ids = sourceNetMembers({ connectivity, memberId: seed })
    const net = { ids, sources: [id], firstSourceTraceId: id }
    for (const memberId of ids) nets.set(memberId, net)
  }
  return [...new Set(nets.values())]
}
