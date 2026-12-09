import type { Matrix } from "../kernel"
import { calculateReciprocityResidual } from "./calculate-reciprocity-residual"
import { fail } from "./diagnostics"

const DEFAULT_STRICT_PASSIVITY = false

/** Allow matrix roundoff relative to the largest coefficient when checking passivity. */
const PASSIVITY_RELATIVE_TOLERANCE = 1e-9

/** Reject nonphysical matrices before frequency interpolation; permit exact lossless null spaces. */
export function assertMatrixPassive({
  matrix,
  isStrict = DEFAULT_STRICT_PASSIVITY,
}: {
  matrix: Matrix
  isStrict?: boolean
}): void {
  const size = matrix.length
  let largest = -Infinity
  for (const row of matrix) {
    for (const coefficient of row) {
      largest = Math.max(largest, Math.abs(coefficient))
    }
  }
  if (!Number.isFinite(largest))
    fail({ code: "matrix_format", text: "Nonfinite cross-section coefficient" })
  if (calculateReciprocityResidual(matrix) > PASSIVITY_RELATIVE_TOLERANCE)
    fail({
      code: "reciprocity",
      text: "Cross-section passivity requires a symmetric matrix",
    })
  if (largest === 0 && !isStrict) return
  // Normalize before adding the diagonal shift so the tolerance remains representable.
  // For loss matrices this tests A + tolerance * I, allowing eigenvalues within roundoff of zero.
  const scale = largest || 1
  const tolerance = PASSIVITY_RELATIVE_TOLERANCE
  const factor = matrix.map((row) => row.map(() => 0))
  for (let i = 0; i < size; i++) {
    for (let j = 0; j <= i; j++) {
      let coefficient = matrix[i][j] / scale
      if (i === j && !isStrict) coefficient += tolerance
      for (let k = 0; k < j; k++) coefficient -= factor[i][k] * factor[j][k]
      if (i === j) {
        if (coefficient < 0 || (isStrict && coefficient <= tolerance)) {
          fail({
            code: "passivity",
            text: "Cross-section matrix has nonpositive field energy; refine the mesh",
          })
        }
        factor[i][j] = Math.sqrt(Math.max(0, coefficient))
        continue
      }
      if (factor[j][j]) {
        factor[i][j] = coefficient / factor[j][j]
        continue
      }
      if (Math.abs(coefficient) > tolerance)
        fail({
          code: "passivity",
          text: "Cross-section loss matrix has an invalid null space",
        })
    }
  }
}
