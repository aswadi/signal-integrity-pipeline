import { test } from "bun:test"
import { assertMatrixPassive } from "../../../src/rlgc/assert-matrix-passive"

test("loss may have a null space", () => {
  assertMatrixPassive({
    matrix: [
      [0, 0],
      [0, 1],
    ],
  })
})
