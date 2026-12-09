import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { Line, Point } from "graphics-debug"
import type { PcbTraceId, SourceTraceId } from "../ids"
import { routeCopperTones } from "./route-copper-tones"
import type { RouteDrawing } from "./route-drawing"
import { routeStroke } from "./route-stroke"

/** A route name and its stage-specific display color. */
interface RouteCopperNet {
  label: string
  color: string
}

/** Contiguous points with the same copper layer and width. */
interface RouteRun {
  points: Point[]
  layer: string
  width: number
}

/** A stage can derive a copper tone from a richer net style. */
type RouteNetColor<Net extends RouteCopperNet> = (
  net: Net | undefined,
) => string

/** Draw a contiguous run using its net, or neutral copper for an unassigned route. */
function drawRouteRun<Net extends RouteCopperNet>({
  run,
  net,
  color,
}: {
  run: RouteRun
  net: Net | undefined
  color: RouteNetColor<Net> | undefined
}): Line[] {
  if (run.points.length <= 1) return []
  let strokeColor: string = routeCopperTones.copper
  if (net !== undefined) strokeColor = net.color
  if (color !== undefined) strokeColor = color(net)
  return routeStroke({ ...run, color: strokeColor, label: net?.label })
}

/** Selected copper as layer-aware strokes, one colour per electrical net. */
/** @internal */
export function routeNets<Net extends RouteCopperNet>({
  db,
  view,
  color,
}: {
  db: CircuitJsonUtilObjects
  view: {
    traces: ReadonlySet<PcbTraceId>
    sources: ReadonlyMap<SourceTraceId, Net>
  }
  color?: RouteNetColor<Net>
}): RouteDrawing["lines"] {
  const lines: Line[] = []
  for (const trace of db.pcb_trace.list()) {
    if (!view.traces.has(trace.pcb_trace_id)) continue
    let net: Net | undefined
    if (trace.source_trace_id !== undefined)
      net = view.sources.get(trace.source_trace_id)
    let run: RouteRun | undefined
    for (const point of trace.route) {
      if (point.route_type !== "wire") {
        if (run) lines.push(...drawRouteRun({ run, net, color }))
        run = undefined
        continue
      }
      if (!run) {
        run = { points: [point], layer: point.layer, width: point.width }
        continue
      }
      if (run.layer !== point.layer || run.width !== point.width) {
        lines.push(...drawRouteRun({ run, net, color }))
        run = {
          points: [...run.points.slice(-1), point],
          layer: point.layer,
          width: point.width,
        }
        continue
      }
      run.points.push(point)
    }
    if (run) lines.push(...drawRouteRun({ run, net, color }))
  }
  return lines
}
