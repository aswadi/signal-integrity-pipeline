import { cju } from "@tscircuit/circuit-json-util"
import type { Point } from "graphics-debug"
import type { RouteView } from "../route-visual-view"
import type { CircuitJson } from "../schema"

/** Which way the selected copper leaves a pin, as a unit vector (east when no copper touches it). */
export function routePinDirection({
  circuit,
  view,
  pin,
}: {
  circuit: CircuitJson
  view: RouteView
  pin: Point
}): Point {
  for (const trace of cju([...circuit]).pcb_trace.list()) {
    if (!view.traces.has(trace.pcb_trace_id)) continue
    const wires = trace.route.filter((point) => point.route_type === "wire")
    for (const [i, point] of wires.entries()) {
      if (Math.hypot(point.x - pin.x, point.y - pin.y) > 1e-3) continue
      const next = wires[i + 1] ?? wires[i - 1]
      if (!next) continue
      const length = Math.hypot(next.x - point.x, next.y - point.y)
      if (length > 1e-9)
        return {
          x: (next.x - point.x) / length,
          y: (next.y - point.y) / length,
        }
    }
  }
  return { x: 1, y: 0 }
}
