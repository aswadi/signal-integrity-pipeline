import { cju } from "@tscircuit/circuit-json-util"
import type { PcbTraceId } from "../ids"
import type { RouteDrawing } from "../route-primitives/route-drawing"
import { routeNets as drawRouteNets } from "../route-primitives/route-nets"
import type { RouteView } from "../route-visual-view"
import type { CircuitJson } from "../schema"
import type { RouteNetColor } from "./route-net-color"

/** Override the selected copper or its tone for a particular stage. */
export function routeNets({
  circuit,
  view,
  traceIds = view.traces,
  color,
}: {
  circuit: CircuitJson
  view: RouteView
  traceIds?: Set<PcbTraceId>
  color?: RouteNetColor
}): RouteDrawing["lines"] {
  return drawRouteNets({
    db: cju([...circuit]),
    view: { traces: traceIds, sources: view.sources },
    color,
  })
}
