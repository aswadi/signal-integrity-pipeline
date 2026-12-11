import type { Matrix } from "../kernel"

/** Swaps rows and columns of a matrix. */
export const transpose = (a: readonly (readonly number[])[]): Matrix =>
  a[0].map((_, j) => a.map((r) => r[j]))
