/** Reject invalid explicit tolerances before planning or simplifying IBIS sources. */
export function validateIbisSwitchingCoefficientTolerance(
  tolerance: number | undefined,
): void {
  if (tolerance === undefined) return
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError(
      "ibisSwitchingCoefficientTolerance must be finite and nonnegative",
    )
  }
}
