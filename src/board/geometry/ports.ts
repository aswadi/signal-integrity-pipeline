import { cju } from "@tscircuit/circuit-json-util"
import type { PcbVia } from "circuit-json"
import { fail } from "../diagnostics"
import type { CircuitJson } from "../schema"
import type { PcbTrace, RoutedPoint } from "./types"

/** Native route points and physical via records match within this distance in millimetres. */
const VIA_MATCH_DISTANCE_MM = 1e-5

/** Validated route points and the physical records that supply their via dimensions. */
interface ResolvedTraceRoute {
  route: RoutedPoint[]
  pcbViasByRouteIndex: Map<number, PcbVia>
}

/** Resolve the physical via records that supply the route via dimensions. */
export function resolveTraceRoute({
  circuit,
  trace,
}: {
  circuit: CircuitJson
  trace: PcbTrace
}): ResolvedTraceRoute {
  let vias: PcbVia[] | undefined
  const pcbViasByRouteIndex = new Map<number, PcbVia>()
  const route = trace.route.map((point, routeIndex): RoutedPoint => {
    if (point.route_type === "through_pad")
      fail("route_type", "Only wire/via routed primitives supported")
    if (point.route_type !== "via") return point
    vias ??= cju([...circuit]).pcb_via.list()
    const matches = vias.filter(
      (via) =>
        (via.pcb_trace_id === trace.pcb_trace_id ||
          (via.source_trace_id !== undefined &&
            via.source_trace_id === trace.source_trace_id)) &&
        (via.pcb_trace_id === undefined ||
          via.pcb_trace_id === trace.pcb_trace_id) &&
        (via.source_trace_id === undefined ||
          via.source_trace_id === trace.source_trace_id) &&
        via.subcircuit_id === trace.subcircuit_id &&
        Math.hypot(via.x - point.x, via.y - point.y) < VIA_MATCH_DISTANCE_MM,
    )
    if (matches.length > 1)
      fail(
        "via_geometry",
        `${trace.pcb_trace_id}: ambiguous native via at ${point.x},${point.y}`,
      )
    if (
      matches[0] &&
      (!matches[0].layers.includes(point.from_layer) ||
        !matches[0].layers.includes(point.to_layer))
    )
      fail(
        "via_geometry",
        `${trace.pcb_trace_id}: physical via layers disagree at ${point.x},${point.y}`,
      )
    const holes = [point.hole_diameter, matches[0]?.hole_diameter].filter(
      (v): v is number => v !== undefined,
    )
    if (
      !holes.length ||
      holes.some((v) => !Number.isFinite(v) || v <= 0 || v !== holes[0])
    )
      fail(
        "via_geometry",
        `${trace.pcb_trace_id}: missing, invalid or conflicting via hole diameters at ${point.x},${point.y}`,
      )
    if (matches[0]) pcbViasByRouteIndex.set(routeIndex, matches[0])
    return { ...point, hole_diameter: holes[0] }
  })
  return { route, pcbViasByRouteIndex }
}
