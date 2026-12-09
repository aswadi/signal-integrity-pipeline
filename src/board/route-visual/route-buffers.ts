import type { GraphicsObject, Point } from "graphics-debug"
import { routePointSpacing } from "../route-primitives/route-point-spacing"
import { routeCanvas } from "../route-visual-primitives"
import { routeTones } from "../route-visual-view"

export type RouteBuffer = {
  point: Point
  direction: Point
  color: string
  driver: boolean
  label?: string
}

/**
 * IBIS buffer glyphs at their pins: a filled ▶ leaving each driver, a hollow ◀ arriving at each receiver, over
 * a dark halo.
 */
export function routeBuffers({
  buffers,
  unit,
}: {
  buffers: readonly RouteBuffer[]
  unit: number
}): NonNullable<GraphicsObject["polygons"]> {
  const drawing = routeCanvas()
  const size = Math.min(
    unit * 1.6,
    routePointSpacing(buffers.map((buffer) => buffer.point)) * 0.48,
  )
  for (const buffer of buffers) {
    let along = { x: -buffer.direction.x, y: -buffer.direction.y }
    let tip = buffer.point
    let fill: string = routeTones.halo
    let stroke = buffer.color
    if (buffer.driver) {
      along = buffer.direction
      tip = {
        x: buffer.point.x + along.x * size * 1.6,
        y: buffer.point.y + along.y * size * 1.6,
      }
      fill = buffer.color
      stroke = routeTones.halo
    }
    const across = { x: -along.y, y: along.x }
    const base = {
      x: tip.x - along.x * size * 1.6,
      y: tip.y - along.y * size * 1.6,
    }
    const points = [
      tip,
      {
        x: base.x + across.x * size * 0.8,
        y: base.y + across.y * size * 0.8,
      },
      {
        x: base.x - across.x * size * 0.8,
        y: base.y - across.y * size * 0.8,
      },
    ]
    drawing.polygons!.push({
      points,
      fill,
      stroke,
      strokeWidth: size * 0.25,
      label: buffer.label,
    })
  }
  return drawing.polygons!
}
