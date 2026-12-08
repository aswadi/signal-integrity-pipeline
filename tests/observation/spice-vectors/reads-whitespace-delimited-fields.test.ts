import { test } from "bun:test"
import assert from "node:assert/strict"
import { formatSpiceVectors, parseSpiceVectors } from "../../../src/observation"

test("reads whitespace-delimited fields and requires the exact sample count", () => {
  const vectors = [
    { name: "time", type: "time", values: [0, 1e-9] },
    { name: "v(n)", type: "voltage", values: [-2, 3] },
  ]
  const header = formatSpiceVectors(vectors).split("Values:")[0]
  const text = `${header}Values:\r\n0\t0\u00a0-2\v1\f1e-9\u20283\r\n`
  assert.deepEqual(parseSpiceVectors(text), vectors)
  assert.throws(() => parseSpiceVectors(`${text}4`), /one finite value/)
  assert.throws(
    () => parseSpiceVectors(text.trimEnd().slice(0, -1)),
    /one finite value/,
  )
})
