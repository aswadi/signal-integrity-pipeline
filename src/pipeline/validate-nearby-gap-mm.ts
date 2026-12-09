/** Default lateral search distance for channel simulation planning, in millimetres. */
const DEFAULT_NEARBY_GAP_MM = 32

/** Shared by the search gap error and the plan drawing. */
export const INVALID_NEARBY_GAP_MESSAGE =
  "Copper search gap must be finite and positive (mm)."

/** Normalize a caller's nearby copper gap at the preparation boundary. */
export function validateNearbyGapMm(
  nearbyGapMm: number = DEFAULT_NEARBY_GAP_MM,
): number {
  if (!Number.isFinite(nearbyGapMm) || nearbyGapMm <= 0) {
    throw new Error(INVALID_NEARBY_GAP_MESSAGE, {
      cause: "nearbyGapMm",
    })
  }
  return nearbyGapMm
}
