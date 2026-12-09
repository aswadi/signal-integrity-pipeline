/** Partial-pivoted LU factors and row swaps for reuse across excitations. */
export interface BoundaryFactors {
  matrix: Float64Array[]
  swaps: Int32Array
}
