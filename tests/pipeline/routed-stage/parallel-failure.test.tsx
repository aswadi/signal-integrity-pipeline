import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedStageSolver } from "../../../src/pipeline"
import {
  ChannelTransientAnalysisSolver,
  type RoutedCapture,
} from "../../../src/simulation"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("reports the first planned transient failure when a later transient rejects first", async () => {
  const { root } = await routedVisualFixture(3)
  type Input = ConstructorParameters<typeof ChannelTransientAnalysisSolver>[0]
  const [inputs] = root
    .getSolver<RoutedStageSolver<Input, RoutedCapture>>(
      "ChannelTransientAnalysisSolver",
    )!
    .getConstructorParams()
  const first = Promise.withResolvers<void>()
  const failures: number[] = []
  const stage = new RoutedStageSolver({
    inputs: inputs.map((input, index) => ({
      ...input,
      context: {
        ...input.context,
        runSolver: async () => {
          if (index === 0) await first.promise
          failures.push(index)
          throw new Error(`transient failure ${index}`)
        },
      },
    })),
    solverClass: ChannelTransientAnalysisSolver,
    maxConcurrentRuns: 2,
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
