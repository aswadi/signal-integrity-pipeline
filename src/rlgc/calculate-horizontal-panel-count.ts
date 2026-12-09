/** Start increasing panel count at six plane distances of horizontal conductor face. */
const FACE_LENGTH_IN_PLANE_DISTANCES = 6

/** Number of graded panels on a horizontal edge at the requested resolution. */
export function calculateHorizontalPanelCount({
  panelsPerEdge,
  lengthMm,
  clearanceMm,
}: {
  panelsPerEdge: number
  lengthMm: number
  clearanceMm: number
}): number {
  return Math.max(
    panelsPerEdge,
    Math.ceil(
      (panelsPerEdge * lengthMm) /
        (FACE_LENGTH_IN_PLANE_DISTANCES * clearanceMm),
    ),
  )
}
