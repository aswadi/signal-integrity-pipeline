import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedStageSolver } from "../../../src/pipeline"
import {
  ChannelTransientAnalysisSolver,
  type RoutedCapture,
} from "../../../src/simulation"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("reports the first planned failure while a later run is still pending", async () => {
  const { root } = await routedVisualFixture(2)
  type Input = ConstructorParameters<typeof ChannelTransientAnalysisSolver>[0]
  const [inputs] = root
    .getSolver<RoutedStageSolver<Input, RoutedCapture>>(
      "ChannelTransientAnalysisSolver",
    )!
    .getConstructorParams()
  const later = Promise.withResolvers<never>()
  let runningSignal: AbortSignal | undefined
  const stage = new RoutedStageSolver({
    inputs: inputs.map(
      (input, index): Input => ({
        ...input,
        context: {
          ...input.context,
          runSolver: async (_request, signal) => {
            if (index === 0) throw new Error("first transient failure")
            runningSignal = signal
            return later.promise
          },
        },
      }),
    ),
    solverClass: ChannelTransientAnalysisSolver,
    maxConcurrentRuns: 2,
  })
  const error = await Promise.race([
    stage.solveAsync().catch((error: unknown) => error),
    Bun.sleep(100),
  ])
  later.reject(new Error("later transient failure"))
  assert.ok(error instanceof Error)
  assert.match(error.message, /first transient failure/)
  assert.ok(runningSignal instanceof AbortSignal)
  assert.equal(runningSignal.aborted, true)
  assert.equal(stage.stats.invocations, 2)
  assert.equal(stage.stats.completedChannelSimulations, 0)
  assert.throws(() => stage.getOutput(), /incomplete/)
})
