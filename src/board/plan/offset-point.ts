import type { Point } from "graphics-debug"
import type { PlanDirection } from "./plan-direction"

/** Place a point relative to a directed glyph's center. */
export function offsetPoint({
  point,
  axis,
  along = 0,
  across = 0,
}: {
  point: Point
  axis: PlanDirection
  along?: number
  across?: number
}): Point {
  return {
    x: point.x + axis.x * along - axis.y * across,
    y: point.y + axis.y * along + axis.x * across,
  }
}
