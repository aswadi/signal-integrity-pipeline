import { roundWireCoordinate } from "./copper/round-wire-coordinate"
import type { TraceWire, UnitDirection } from "./copper-geometry-types"

/** Ignore zero-length copper and section boundaries already at a wire end. */
export const MIN_WIRE_LENGTH_MM = 1e-7

/** Canonical direction and projected coordinates for a straight wire. */
type WireProjection = Pick<
  TraceWire,
  "direction" | "longitudinalMinMm" | "longitudinalMaxMm" | "lateralOffsetMm"
>

/** Project physical endpoints onto canonical longitudinal and lateral axes. */
export function projectWire({
  startPoint,
  endPoint,
  lengthMm,
}: {
  startPoint: readonly [number, number]
  endPoint: readonly [number, number]
  lengthMm: number
}): WireProjection {
  const dx = endPoint[0] - startPoint[0]
  const dy = endPoint[1] - startPoint[1]
  const directionX = roundWireCoordinate(dx / lengthMm)
  let sign = 1
  if (directionX < 0 || (directionX === 0 && dy < 0)) sign = -1
  const direction: UnitDirection = [
    (sign * dx) / lengthMm,
    (sign * dy) / lengthMm,
  ]
  const startProjectionMm =
    startPoint[0] * direction[0] + startPoint[1] * direction[1]
  const endProjectionMm =
    endPoint[0] * direction[0] + endPoint[1] * direction[1]
  return {
    direction,
    longitudinalMinMm: Math.min(startProjectionMm, endProjectionMm),
    longitudinalMaxMm: Math.max(startProjectionMm, endProjectionMm),
    lateralOffsetMm:
      -startPoint[0] * direction[1] + startPoint[1] * direction[0],
  }
}
