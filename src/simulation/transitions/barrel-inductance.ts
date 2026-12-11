import log from "@stdlib/math/base/special/ln/lib/index.js"
import { POST_INDUCTANCE_PER_MM } from "./barrel-constants"

/** Aspect-ratio multiplier in the regularized short via approximation. */
const BARREL_ASPECT_MULTIPLIER = 4

/** Regularized TI short via approximation, h/d in mm, result H; the original uses inches and 5.08 nH. */
export function barrelInductance({
  height,
  diameter,
}: {
  height: number
  diameter: number
}): number {
  return (
    POST_INDUCTANCE_PER_MM *
    height *
    (log(1 + (BARREL_ASPECT_MULTIPLIER * height) / diameter) + 1)
  )
}
