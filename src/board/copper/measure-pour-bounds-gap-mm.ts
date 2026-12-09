import type { ReferencePour } from "../copper-geometry-types"
import { getRingBounds } from "../geometry/get-ring-bounds"
import type { CopperPoint } from "../geometry/types"

/** A lower bound on measurePourGapMm: the distance from the point to the pour's outer bounding box. */
export function measurePourBoundsGapMm({
  point,
  pour,
}: {
  point: Readonly<CopperPoint>
  pour: ReferencePour
}): number {
  const [minX, minY, maxX, maxY] = getRingBounds(pour.polygon[0])
  return Math.hypot(
    Math.max(minX - point[0], 0, point[0] - maxX),
    Math.max(minY - point[1], 0, point[1] - maxY),
  )
}
