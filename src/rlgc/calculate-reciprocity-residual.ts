import type { Matrix } from "../kernel"

/** Maximum unprojected reciprocity error, scaled by the largest matrix coefficient. */
export function calculateReciprocityResidual(matrix: Matrix): number {
  let residual = 0
  let largest = 0
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix.length; j++) {
      residual = Math.max(residual, Math.abs(matrix[i][j] - matrix[j][i]))
      largest = Math.max(largest, Math.abs(matrix[i][j]))
    }
  }
  if (largest === 0) return 0
  return residual / largest
}
