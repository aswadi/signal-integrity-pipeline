import type { Matrix } from "../kernel"

/** Zero-filled square matrix in conductor order. */
export function createZeroMatrix(size: number): Matrix {
  return Array.from({ length: size }, () => Array(size).fill(0))
}
