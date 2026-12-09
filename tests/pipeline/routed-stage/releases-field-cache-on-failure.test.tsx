import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedStageSolver } from "../../../src/pipeline"
import { TransmissionLineRlgcSolver } from "../../../src/rlgc"
import { renderTransmissionLineRlgcInput } from "../../fixtures/transmission-line-rlgc"

test("a failed field stage releases shared matrices and completed outputs while retaining its diagnostic drawing", async () => {
  const input = await renderTransmissionLineRlgcInput()
  const { copperGeometry } = input
  const invalid = {
    ...input,
    copperGeometry: {
      ...copperGeometry,
      geometry: {
        ...copperGeometry.geometry,
        sections: copperGeometry.geometry.sections.map((section) => ({
          ...section,
          references: [],
        })),
      },
    },
  }
  const failure = /at least one solid reference plane/
  const standalone = new TransmissionLineRlgcSolver(invalid)
  assert.throws(() => standalone.solve(), failure)

  for (const asyncStepping of [false, true]) {
    const stage = new RoutedStageSolver({
      inputs: [input, invalid, input],
      solverClass: TransmissionLineRlgcSolver,
    })
    const first = stage["current"]
    assert.ok(first instanceof TransmissionLineRlgcSolver)
    const sharedCache = first["cache"]
    if (asyncStepping) await assert.rejects(stage.solveAsync(), failure)
    else assert.throws(() => stage.solve(), failure)

    assert.equal(stage.failed, true)
    assert.equal(stage.stats.completedChannelSimulations, 1)
    assert.equal(sharedCache.size, 0)
    assert.equal(stage["itemFactory"], undefined)
    assert.equal(stage["outputs"].length, 0)
    assert.deepEqual(stage.visualize(), standalone.visualize())
    assert.throws(() => stage.getOutput(), /incomplete/)
  }
})
