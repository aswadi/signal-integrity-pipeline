import type { Matrix } from "../kernel"
import { factorBoundaryMatrix } from "./factor-boundary-matrix"
import { solveBoundarySystem } from "./solve-boundary-system"

/** Inverse of a conductor matrix (not of the field operator). */
export function calculateMatrixInverse(matrix: Matrix): Matrix {
  const rightHandSides = matrix.map((row, i) =>
    row.map((_, j) => Number(i === j)),
  )
  const factors = factorBoundaryMatrix(
    matrix.map((row) => Float64Array.from(row)),
  )
  return solveBoundarySystem({ factors, rightHandSides })
}
