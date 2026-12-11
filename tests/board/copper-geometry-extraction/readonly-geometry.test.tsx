import { test } from "bun:test"
import assert from "node:assert/strict"
import { CopperGeometryExtractionSolver } from "../../../src/board"
import {
  CopperTrace,
  copperExperiment,
  renderCopperGeometryBoard,
} from "../../fixtures/copper-geometry-board"

test("declares the frozen copper geometry fields readonly", async () => {
  const circuit = await renderCopperGeometryBoard({
    children: <CopperTrace name="Signal" />,
  })
  const solver = new CopperGeometryExtractionSolver(
    copperExperiment({ circuit }),
  )
  solver.solve()
  const experiment = solver.getOutput()
  const copper = experiment.copper!
  assert.throws(() => {
    // @ts-expect-error The published circuit is readonly.
    experiment.circuitJson = []
  }, TypeError)
  assert.throws(() => {
    // @ts-expect-error The published scope is readonly.
    experiment.scope = { ...experiment.scope }
  }, TypeError)
  assert.throws(() => {
    // @ts-expect-error The extracted geometry is readonly.
    experiment.copper = { ...experiment.copper }
  }, TypeError)
  assert.throws(() => {
    // @ts-expect-error The published mask thickness is readonly.
    copper.maskThicknessMm = null
  }, TypeError)
})
