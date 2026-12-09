import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedPipelineSolver } from "../../../src/pipeline"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("steps each transient sequentially for an injected single-flight runner", async () => {
  const { root: fixture } = await routedVisualFixture(3)
  let running = false
  let started = 0
  const root = new RoutedPipelineSolver({
    input: fixture.inputProblem,
    context: {
      progress: () => undefined,
      runSolver: async (request) => {
        assert.equal(running, false, "the previous call is still in flight")
        running = true
        started++
        try {
          return await fixture.context.runSolver(request)
        } finally {
          running = false
        }
      },
    },
  })
  await root.solveAsync()
  assert.equal(started, 3)
  assert.deepEqual(root.getOutput(), fixture.getOutput())
})
