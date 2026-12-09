import { hypotenuse } from "../../kernel"
import type { CopperPoint } from "../geometry/types"

/** Shortest distance from a point to a finite wire or a lone endpoint. */
export function measureChordDistanceMm({
  point,
  startPoint,
  endPoint,
}: {
  point: Readonly<CopperPoint>
  startPoint: Readonly<CopperPoint>
  endPoint: Readonly<CopperPoint>
}): number {
  const dx = endPoint[0] - startPoint[0]
  const dy = endPoint[1] - startPoint[1]
  const lengthSquaredMm2 = dx * dx + dy * dy
  const offsetX = point[0] - startPoint[0]
  const offsetY = point[1] - startPoint[1]
  if (lengthSquaredMm2 === 0) return hypotenuse(offsetX, offsetY)
  const fraction = Math.max(
    0,
    Math.min(1, (offsetX * dx + offsetY * dy) / lengthSquaredMm2),
  )
  return hypotenuse(offsetX - fraction * dx, offsetY - fraction * dy)
}
