import { cju } from "@tscircuit/circuit-json-util"
import type { RouteNet, RouteView } from "../route-visual-view"
import type { CircuitJson } from "../schema"
import type { RouteStripRow } from "./route-strip-row"

/** Each selected net's routed length from its copper, in net order. */
export function routeLengths({
  circuit,
  view,
}: {
  circuit: CircuitJson
  view: RouteView
}): RouteStripRow[] {
  const lengths = new Map<RouteNet, number>()
  for (const trace of cju([...circuit]).pcb_trace.list()) {
    if (!view.traces.has(trace.pcb_trace_id)) continue
    const net = view.sources.get(trace.source_trace_id ?? "")
    if (!net) continue
    const wires = trace.route.filter((point) => point.route_type === "wire")
    lengths.set(
      net,
      (lengths.get(net) ?? 0) +
        wires
          .slice(1)
          .reduce(
            (sum, point, i) =>
              sum + Math.hypot(point.x - wires[i].x, point.y - wires[i].y),
            0,
          ),
    )
  }
  return [...lengths].map(([net, length]) => ({ net, length }))
}
