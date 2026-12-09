import type { GraphicsObject, Point } from "graphics-debug"
import { routeCircle as circle } from "../route-primitives/route-circle"
import { routeCanvas } from "../route-visual-primitives"
import { routeTones } from "../route-visual-view"

/** The one via glyph every stage uses: a white ring over a dark halo. */
export function routeVia({
  center,
  radius,
}: {
  center: Point
  radius: number
}): NonNullable<GraphicsObject["polygons"]> {
  const drawing = routeCanvas()
  drawing.polygons!.push({
    points: circle({ center, radius: radius * 1.2 }),
    stroke: routeTones.halo,
    strokeWidth: radius * 0.5,
  })
  drawing.polygons!.push({
    points: circle({ center, radius }),
    stroke: routeTones.via,
    strokeWidth: radius * 0.28,
  })
  return drawing.polygons!
}
