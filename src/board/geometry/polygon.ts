import { inRing } from "./in-ring"
import type { CopperPoint as Point } from "./types"

/** Point in outer ring and in no cutout. */
export function polygonContains({
  point,
  polygon,
}: {
  point: Readonly<Point>
  polygon: readonly (readonly Readonly<Point>[])[]
}): boolean {
  if (!inRing({ point, ring: polygon[0] })) return false
  return !polygon.slice(1).some((ring) => inRing({ point, ring }))
}
