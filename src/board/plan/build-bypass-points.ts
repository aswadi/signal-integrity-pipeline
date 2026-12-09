import type { Point } from "graphics-debug"
import { getDirection } from "./get-direction"
import { offsetPoint } from "./offset-point"

/** Raise the conceptual bypass off the physical trace between the same terminals. */
export function buildBypassPoints({
  from,
  to,
  unitMm,
}: {
  from: Point
  to: Point
  unitMm: number
}): Point[] {
  const axis = getDirection({ from, to })
  const riseMm = Math.min(axis.lengthMm / 4, unitMm * 5)
  let side = 1
  if (axis.x < 0) side = -1
  return [
    from,
    offsetPoint({
      point: from,
      axis,
      along: axis.lengthMm / 2,
      across: riseMm * side,
    }),
    to,
  ]
}
