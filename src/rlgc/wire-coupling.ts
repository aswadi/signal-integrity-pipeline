import type { RlgcMatrices } from "./cross-section"
import type { PairCoupling } from "./pair-coupling"

/** A pair is coupled when either normalized mutual reaches 0.5%. */
const COUPLING_THRESHOLD = 0.005

/** Compute the dimensionless magnitude of the mutual between two conductors. */
function normalizeMutual(matrix: readonly (readonly number[])[]): number {
  return Math.abs(matrix[0][1]) / Math.sqrt(matrix[0][0] * matrix[1][1])
}

/** Screen a pair with the same inclusive threshold for electric and magnetic coupling. */
export function screenWirePair({
  wireSectionIndex,
  wireIndices,
  rlgcMatrices,
}: {
  wireSectionIndex: number
  wireIndices: PairCoupling["wireIndices"]
  rlgcMatrices: RlgcMatrices
}): PairCoupling {
  const normalizedMutualCapacitance = normalizeMutual(
    rlgcMatrices.capacitanceFaradsPerMeter,
  )
  const normalizedMutualInductance = normalizeMutual(
    rlgcMatrices.externalInductanceHenriesPerMeter,
  )
  return {
    wireSectionIndex,
    wireIndices,
    normalizedMutualCapacitance,
    normalizedMutualInductance,
    isCoupled:
      Math.max(normalizedMutualCapacitance, normalizedMutualInductance) >=
      COUPLING_THRESHOLD,
  }
}
