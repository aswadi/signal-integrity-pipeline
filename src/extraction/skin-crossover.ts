/**
 * Rate shift that turns R_dc + S z(s) into R_dc + S (z(s + shift) - z(shift)). With z(s) = sqrt(s / pi), the series
 * impedance becomes sqrt(R_dc^2 + S^2 s / pi): exactly R_dc at DC, rising as f^2 just above it, and S (1 + j) sqrt(f)
 * once skin effect dominates. The plain sum R_dc + S z(s) counts both asymptotes at once through the crossover.
 */
export function skinCrossover({
  dcResistance,
  skinResistance,
}: {
  dcResistance: number
  skinResistance: number
}): number {
  if (!(skinResistance > 0)) return 0
  return Math.PI * (dcResistance / skinResistance) ** 2
}
