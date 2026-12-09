/** Coordinate precision in mm and component precision for direction grouping. */
const WIRE_COORDINATE_DECIMAL_PLACES = 7

/** Round longitudinal positions and direction components on the same grid. */
export function roundWireCoordinate(coordinate: number): number {
  return Number(coordinate.toFixed(WIRE_COORDINATE_DECIMAL_PLACES)) + 0
}
