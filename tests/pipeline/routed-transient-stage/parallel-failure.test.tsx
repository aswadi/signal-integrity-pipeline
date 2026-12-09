import { test } from "bun:test"
import assert from "node:assert/strict"
import {
  type RoutedStageSolver,
  RoutedTransientStage,
} from "../../../src/pipeline"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("reports the first planned transient failure when a later transient rejects first", async () => {
  const { root } = await routedVisualFixture(3)
  const [{ experiments }] = root
    .getSolver<RoutedStageSolver>("ChannelTransientAnalysisSolver")!
    .getConstructorParams()
  const first = Promise.withResolvers<void>()
  const failures: number[] = []
  let invocations = 0
  const stage = new RoutedTransientStage({
    experiments,
    context: {
      maxConcurrentRuns: 2,
      progress: () => undefined,
      runSolver: async () => {
        const index = invocations++
        if (index === 0) await first.promise
        failures.push(index)
        throw new Error(`transient failure ${index}`)
      },
    },
  })
  const failure = assert.rejects(stage.solveAsync(), /transient failure 0/)
  assert.deepEqual(failures, [1])
  assert.equal(stage.failed, false)
  first.resolve()
  await failure
  assert.deepEqual(failures, [1, 0])
  assert.equal(stage.stats.invocations, 2)
  assert.equal(stage.stats.completedChannelSimulations, 0)
  assert.throws(() => stage.getOutput(), /incomplete/)
})
