import { test } from "bun:test"
import assert from "node:assert/strict"
import {
  dielectricPole,
  peakAcCurrents,
} from "../../../fixtures/dielectric-pole-ac"
import { ngspiceAvailable } from "../../../support/golden-checks"

test.skipIf(!ngspiceAvailable())(
  "shared dielectric states match per-branch RC currents with signed coupling",
  () => {
    const shared = dielectricPole({
      nodes: ["a", "b", "c", "unused"],
      rows: [
        [4e-12, -1e-12, 2e-12, 0],
        [-1e-12, 5e-12, 0, 0],
        [2e-12, 0, 2e-12, 0],
        [0, 0, 0, 0],
      ],
      rate: 1e9,
    })
    assert.equal(shared.filter((line) => line.startsWith("C")).length, 3)
    const peaks = peakAcCurrents({
      elements: [
        "Va a 0 DC 0 AC 1 0",
        "Vb b 0 DC 0 AC 0.8 140",
        "Vc c 0 DC 0 AC 0.5 -50",
        ...shared,
        "Vx x 0 DC 0 AC 1 0",
        "Vy y 0 DC 0 AC 0.8 140",
        "Vz z 0 DC 0 AC 0.5 -50",
        // Separate RC branches for x, y, x - y and x + z.
        "Cx x nx 1e-12",
        "Rx nx 0 1000",
        "Cy y ny 4e-12",
        "Ry ny 0 250",
        "Cxy x nxy 1e-12",
        "Rxy nxy y 1000",
        "Exz sum x z 0 1",
        "Vsense sum cxz 0",
        "Cxz cxz nxz 2e-12",
        "Rxz nxz 0 500",
        "Fz z 0 Vsense 1",
      ],
      sweep: "dec 6 1e5 1e11",
      expressions: ["i(va)-i(vx)", "i(vb)-i(vy)", "i(vc)-i(vz)"],
    })
    for (const peak of peaks) assert.ok(peak < 1e-13, `${peak} A`)
  },
)
