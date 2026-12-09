/** Significant digits written for SPICE coefficients. */
const COEFFICIENT_PRECISION = 12

/** Stable SPICE precision, bounded far beyond board tolerances. */
export function spiceCoefficient(coefficient: number): string {
  return Number(coefficient.toPrecision(COEFFICIENT_PRECISION)).toString()
}
