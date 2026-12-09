import type { TraceWire } from "../copper-geometry-types"
import type { CopperPoint } from "../geometry/types"

/** Convert a longitudinal position to board coordinates on the wire centerline. */
export function getWirePoint({
  wire,
  positionMm,
}: {
  wire: Pick<TraceWire, "direction" | "lateralOffsetMm">
  positionMm: number
}): CopperPoint {
  const [x, y] = wire.direction
  return [
    x * positionMm - y * wire.lateralOffsetMm,
    y * positionMm + x * wire.lateralOffsetMm,
  ]
}
