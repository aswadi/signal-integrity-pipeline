import { test } from "bun:test"
import assert from "node:assert/strict"
import { CopperGeometryExtractionSolver } from "../../src/board"
import {
  type RoutedStageSolver,
  RoutedTransientStage,
  routedStage,
} from "../../src/pipeline"
import { routedVisualFixture } from "../fixtures/routed-visual"

test("a flat stage drains real TSX channel simulation inputs in order and retains the last drawing", async () => {
  const { root } = await routedVisualFixture(2)
  const sections = root.getSolver<RoutedStageSolver>(
    "CopperGeometryExtractionSolver",
  )!
  const [{ experiments }] = sections.getConstructorParams()
  const Stage = routedStage(CopperGeometryExtractionSolver)
  const stage = new Stage({ experiments: experiments.toReversed() })
  stage.step()
  assert.equal(
    stage.stats.completedChannelSimulations,
    0,
    "one step cannot consume an entire multi-route channelSimulation",
  )
  assert.throws(() => stage.getOutput(), /incomplete/)
  stage.solve()
  assert.deepEqual(
    stage.getOutput(),
    [...root.experimentsAfter("CopperGeometryExtractionSolver")].reverse(),
  )
  assert.equal(stage.getArtifacts().length, 4)
  assert.equal(stage.stats.completedChannelSimulations, 2)
  assert.equal(stage.progress, 1)
  const last = new CopperGeometryExtractionSolver(experiments[0])
  last.solve()
  assert.deepEqual(stage.visualize(), last.visualize())
  assert.equal(stage.activeSubSolver, undefined)
})

test("an empty transient stage completes synchronously without invoking the runtime", () => {
  const stage = new RoutedTransientStage({ experiments: [] })
  stage.solve()
  assert.deepEqual(stage.getOutput(), [])
  assert.deepEqual(stage.getArtifacts(), [])
  assert.equal(stage.progress, 1)
})

test("a failing channel simulation stops the flat stage before later channel simulations or partial outputs", async () => {
  const { root } = await routedVisualFixture(2)
  const [{ experiments }] = root
    .getSolver<RoutedStageSolver>("ChannelTransientAnalysisSolver")!
    .getConstructorParams()
  let calls = 0
  const stage = new RoutedTransientStage({
    experiments,
    context: {
      progress: (): void => undefined,
      runSolver: async () => {
        calls++
        throw new Error("bounded engine failure")
      },
    },
  })
  await assert.rejects(stage.solveAsync(), /bounded engine failure/)
  assert.equal(calls, 1)
  assert.equal(stage.failed, true)
  assert.match(stage.error!, /bounded engine failure/)
  assert.equal(stage.stats.completedChannelSimulations, 0)
  assert.throws(() => stage.getOutput(), /incomplete/)
})
