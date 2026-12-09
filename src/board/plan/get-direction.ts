import type { Point } from "graphics-debug"
import type { PlanDirection } from "./plan-direction"

/** Normalize direction, with a right-facing glyph for coincident or unplaced targets. */
export function getDirection({
  from,
  to,
}: {
  from: Point
  to?: Point
}): PlanDirection {
  if (!to) return { x: 1, y: 0, lengthMm: 0 }
  const x = to.x - from.x
  const y = to.y - from.y
  const lengthMm = Math.hypot(x, y)
  if (lengthMm === 0) return { x: 1, y: 0, lengthMm }
  return { x: x / lengthMm, y: y / lengthMm, lengthMm }
}
