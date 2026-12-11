export { type Matrix, symmetrize } from "../kernel"

/** Adds up a list of numbers (0 for an empty list). */
export const sum = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0)
