import { test } from "bun:test"
import assert from "node:assert/strict"
import { CopperGeometryExtractionSolver } from "../../../src/board"
import {
  CopperTrace,
  copperExperiment,
  renderCopperGeometryBoard,
} from "../../fixtures/copper-geometry-board"

test("publishes the immutable circuit and copper scope supplied by planning", async () => {
  const circuit = await renderCopperGeometryBoard({
    children: <CopperTrace name="Signal" />,
  })
  const input = copperExperiment({ circuit })
  const solver = new CopperGeometryExtractionSolver(input)
  solver.solve()
  const produced = solver.getOutput()
  assert.equal(produced.circuitJson, input.circuitJson)
  assert.equal(produced.scope, input.scope)
  assert(Object.isFrozen(produced))
  assert(Object.isFrozen(solver.getArtifacts()))
  assert(solver.getArtifacts().every((artifact) => Object.isFrozen(artifact)))
})
