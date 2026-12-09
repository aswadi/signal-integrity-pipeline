import type { Scope } from "../model"
import type { RouteDrawing } from "./route-primitives/route-drawing"
import type { RouteNetColor } from "./route-visual/route-net-color"
import { routeNets } from "./route-visual/route-nets"
import { routeCanvas } from "./route-visual-primitives"
import { routeView } from "./route-visual-view"
import type { CircuitJson } from "./schema"

export { getPointBounds } from "./plan/get-point-bounds"
export { routeFailure } from "./route-primitives/route-failure"
export { routeMarks } from "./route-primitives/route-marks"
export { routeStroke } from "./route-primitives/route-stroke"
export { routeText } from "./route-primitives/route-text"
export { routeDisplayItems } from "./route-visual/route-display-items"

export { type RouteFrame, routeFrame } from "./route-visual/route-frame"
export { routeHue } from "./route-visual/route-hue"
export { routeOutline } from "./route-visual/route-outline"
export { routeCanvas } from "./route-visual-primitives"
export {
  type RouteNet,
  type RouteView,
  routeTones,
  routeView,
} from "./route-visual-view"

/**
 * The problem's canvas with its selected copper in net colours; without a scope it is empty, so the whole
 * board shows.
 */
export function routeBoardDrawing({
  circuit,
  scope,
  color,
}: {
  circuit: CircuitJson
  scope: Scope | undefined
  color?: RouteNetColor
}): RouteDrawing {
  if (!scope) return routeCanvas()
  const view = routeView({ circuit, scope })
  return { ...routeCanvas(view), lines: routeNets({ circuit, view, color }) }
}
