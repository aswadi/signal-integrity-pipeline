import { test } from "bun:test"
import assert from "node:assert/strict"
import { CopperGeometryExtractionSolver } from "../../../src/board"
import {
  CopperTrace,
  copperExperiment,
  renderCopperGeometryBoard,
} from "../../fixtures/copper-geometry-board"

test("captures mutable board, scope and required ports when constructed", async () => {
  const circuitJson = await renderCopperGeometryBoard({
    children: <CopperTrace name="Signal" />,
  })
  const input = copperExperiment({
    circuit: circuitJson,
    required: ["SignalStart"],
  })
  const copperScope = structuredClone(input.scope)
  const extractedPcbTraceIds = [...copperScope.extractedPcbTraceIds]
  const requiredSourcePortIds = [...input.requiredSourcePortIds]
  const solver = new CopperGeometryExtractionSolver({
    ...input,
    circuitJson,
    scope: { ...copperScope, extractedPcbTraceIds },
    requiredSourcePortIds,
  })
  const recordCount = circuitJson.length
  circuitJson.length = 0
  extractedPcbTraceIds.length = 0
  requiredSourcePortIds.length = 0
  solver.solve()
  const experiment = solver.getOutput()
  assert.equal(experiment.circuitJson.length, recordCount)
  assert.equal(experiment.scope.extractedPcbTraceIds.length, 1)
  assert.equal(experiment.copper!.padContacts.length, 2)
})
