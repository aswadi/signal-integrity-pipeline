import { test } from "bun:test"
import assert from "node:assert/strict"
import {
  type RoutedStageSolver,
  RoutedTransientStage,
} from "../../../src/pipeline"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("reports the first planned failure while a later run is still pending", async () => {
  const { root } = await routedVisualFixture(2)
  const [{ experiments }] = root
    .getSolver<RoutedStageSolver>("ChannelTransientAnalysisSolver")!
    .getConstructorParams()
  const later = Promise.withResolvers<never>()
  let runningSignal: AbortSignal | undefined
  let invocations = 0
  const stage = new RoutedTransientStage({
    experiments,
    context: {
      maxConcurrentRuns: 2,
      progress: () => undefined,
      runSolver: async (_request, signal) => {
        if (invocations++ === 0) throw new Error("first transient failure")
        runningSignal = signal
        return later.promise
      },
    },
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
