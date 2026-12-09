import type { Matrix } from "../kernel"
import type { BoundaryFactors } from "./boundary-factors"

/** Apply the saved factors without changing the right-hand sides. */
export function solveBoundarySystem({
  factors: { matrix, swaps },
  rightHandSides,
}: {
  factors: BoundaryFactors
  rightHandSides: Matrix
}): Matrix {
  const n = matrix.length
  const result = rightHandSides.map((row) => [...row])
  const m = result[0].length
  for (let k = 0; k < n; k++) {
    const row = result[k]
    result[k] = result[swaps[k]]
    result[swaps[k]] = row
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < i; k++) {
      for (let j = 0; j < m; j++) result[i][j] -= matrix[i][k] * result[k][j]
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = 0; j < m; j++) {
      for (let k = i + 1; k < n; k++)
        result[i][j] -= matrix[i][k] * result[k][j]
      result[i][j] /= matrix[i][i]
    }
  }
  return result
}
