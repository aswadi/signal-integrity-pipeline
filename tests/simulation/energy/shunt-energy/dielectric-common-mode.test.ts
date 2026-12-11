import { test } from "bun:test"
import assert from "node:assert/strict"
import { causalLossPoles } from "../../../../src/extraction"
import {
  dielectricPole,
  peakAcCurrents,
} from "../../../fixtures/dielectric-pole-ac"
import { ngspiceAvailable } from "../../../support/golden-checks"

test.skipIf(!ngspiceAvailable())(
  "a pure difference coupling draws no common-mode current",
  () => {
    const { rate } = causalLossPoles().at(-1)!
    const frequency = rate / (2 * Math.PI)
    const loss = dielectricPole({
      nodes: ["a", "b"],
      rows: [
        [1e-12, -1e-12],
        [-1e-12, 1e-12],
      ],
      rate,
    })
    const peaks = peakAcCurrents({
      elements: ["Va a 0 DC 0 AC 1", "Vb b 0 DC 0 AC 1", ...loss],
      sweep: `lin 1 ${frequency} ${frequency}`,
      expressions: ["i(va)", "i(vb)"],
    })
    // Allow roundoff in the solve. The independently rounded stamps drew ~9e-14 A per port.
    for (const peak of peaks) assert.ok(peak < 5e-15, `${peak} A`)
  },
)
