/** Merge floating-point copies of one boundary before making panels; never create zero-size seams. */
export function mergeCoordinates({
  coordinatesMm,
  coordinateToleranceMm,
}: {
  coordinatesMm: number[]
  coordinateToleranceMm: number
}): number[] {
  return [...coordinatesMm]
    .sort((a, b) => a - b)
    .filter(
      (coordinateMm, i, sorted) =>
        !i || coordinateMm - sorted[i - 1] > coordinateToleranceMm,
    )
}
