import type { Matrix } from "../kernel"
import { sum } from "./linalg"
import { transpose } from "./transpose"

/** Ordinary matrix product a·b. */
export const multiply = ({
  a,
  b,
}: {
  a: readonly (readonly number[])[]
  b: readonly (readonly number[])[]
}): Matrix =>
  a.map((r) => transpose(b).map((c) => sum(r.map((v, k) => v * c[k]))))
