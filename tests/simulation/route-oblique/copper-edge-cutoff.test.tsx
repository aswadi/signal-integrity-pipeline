import { expect, test } from "bun:test"
import { CopperGeometryExtractionSolver } from "../../../src/board"
import { TransmissionLineRlgcSolver } from "../../../src/rlgc"
import { routeLadder, routeOblique } from "../../../src/simulation"
import {
  CopperTrace,
  getCopperGeometryExtractionInput,
  renderCopperGeometryBoard,
} from "../../fixtures/copper-geometry-board"

test("includes an oblique wire pair at the copper-edge cutoff", async () => {
  // The closest centerline points are 0.75 mm apart, with two 0.125 mm half-widths.
  const circuit = await renderCopperGeometryBoard({
    children: (
      <>
        <CopperTrace name="Selected" startX={-4} endX={0} width={0.25} />
        <CopperTrace
          name="Neighbour"
          net="net.OTHER"
          startX={0.75}
          endX={5}
          endY={0.3}
          width={0.25}
        />
      </>
    ),
  })
  const input = getCopperGeometryExtractionInput({ circuit, distanceMm: 1 })
  const geometrySolver = new CopperGeometryExtractionSolver(input)
  geometrySolver.solve()
  const copperGeometry = geometrySolver.getOutput().value
  expect(copperGeometry.geometry.wires).toHaveLength(2)

  const materials = {
    maskThicknessMm: 0.02,
    maskRelativePermittivity: 3.3,
    maskLossTangent: 0.025,
    laminateLossTangent: 0.02,
  }
  const rlgcSolver = new TransmissionLineRlgcSolver({
    copperGeometry,
    materials,
    artifactPrefix: "test",
  })
  rlgcSolver.solve()
  const extracted = rlgcSolver.getOutput().value
  const ladder = routeLadder({
    extracted,
    endpoint: ({ wire, point }) => `n${wire.wireIndex}_${point.join("_")}`,
    riseSeconds: 230e-12,
  })
  const obliqueInput = {
    geometry: copperGeometry.geometry,
    extracted,
    ladder,
    materials,
  }
  const cutoffMm = 0.5
  const atCutoff = routeOblique({
    ...obliqueInput,
    scope: { ...input.copperScope, nearbyGapMm: cutoffMm },
  })
  const belowCutoff = routeOblique({
    ...obliqueInput,
    scope: { ...input.copperScope, nearbyGapMm: cutoffMm - 1e-7 },
  })

  expect(atCutoff.records).toHaveLength(1)
  expect(belowCutoff.records).toHaveLength(0)
})
