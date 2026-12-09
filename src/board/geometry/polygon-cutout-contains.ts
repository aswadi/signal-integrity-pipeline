import { inRing } from "./in-ring"
import type { CopperPoint as Point } from "./types"

/** Point in an enclosed opening, rather than outside the pour outline. */
export function polygonCutoutContains({
  point,
  polygon,
}: {
  point: Readonly<Point>
  polygon: readonly (readonly Readonly<Point>[])[]
}): boolean {
  return (
    inRing({ point, ring: polygon[0] }) &&
    polygon.slice(1).some((ring) => inRing({ point, ring }))
  )
}
