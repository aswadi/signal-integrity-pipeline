import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedStageSolver } from "../../../src/pipeline"
import { TransmissionLineRlgcSolver } from "../../../src/rlgc"
import { renderTransmissionLineRlgcInput } from "../../fixtures/transmission-line-rlgc"

test("later channels evict the oldest matrices at the stage-wide cache limit", async () => {
  const input = await renderTransmissionLineRlgcInput()
  const { copperGeometry } = input
  const { geometry } = copperGeometry
  const [section] = geometry.sections
  const [wire] = section.wires
  const limit = 256
  const firstSection = { ...section, wires: [wire] }
  const sections = Array.from({ length: limit }, (_, index) => ({
    ...section,
    wires: [{ ...wire, widthMm: wire.widthMm + (index + 1) / 1000 }],
  }))
  const first = {
    ...input,
    copperGeometry: {
      ...copperGeometry,
      geometry: { ...geometry, sections: [firstSection] },
    },
  }
  const second = {
    ...input,
    panelsPerEdge: 6,
    copperGeometry: {
      ...copperGeometry,
      geometry: { ...geometry, sections },
    },
  }
  const stage = new RoutedStageSolver({
    inputs: [first, second, first],
    solverClass: TransmissionLineRlgcSolver,
  })
  const current = stage["current"]
  assert.ok(current instanceof TransmissionLineRlgcSolver)
  const sharedCache = current["cache"]
  while (stage.stats.completedChannelSimulations !== 2) stage.step()
  assert.equal(sharedCache.size, limit)

  stage.solve()
  assert.equal(stage.stats.uniqueSolveCount, limit + 2)
  assert.equal(sharedCache.size, 0)
  assert.deepEqual(stage.getOutput().value[2], stage.getOutput().value[0])
}, 20_000)
