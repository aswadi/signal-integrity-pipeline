import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedPipelineSolver } from "../../../src/pipeline"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("bounds transient runs and publishes captures and artifacts in planning order", async () => {
  const { root: fixture } = await routedVisualFixture(5)
  const gates = Array.from({ length: 5 }, () => Promise.withResolvers<void>())
  const completed: number[] = []
  const progress: string[] = []
  let started = 0
  const root = new RoutedPipelineSolver({
    input: fixture.inputProblem,
    context: {
      maxConcurrentRuns: 2,
      progress: (message) => progress.push(message),
      runSolver: async (request) => {
        const index = started++
        await gates[index].promise
        const result = await fixture.context.runSolver(request)
        completed.push(index)
        return { ...result, stdout: `result ${index}` }
      },
    },
  })
  root.solveUntilStage("ChannelTransientAnalysisSolver")
  // The pipeline constructs a stage on the step before it starts running that stage.
  await root.stepAsync()
  for (const [first, end] of [
    [0, 2],
    [2, 4],
    [4, 5],
  ]) {
    const step = root.stepAsync()
    assert.equal(started, end)
    assert.throws(() => root.getOutput(), /incomplete/)
    for (let i = end - 1; i >= first; i--) gates[i].resolve()
    await step
    const stage = root.getSolver("ChannelTransientAnalysisSolver")!
    assert.equal(stage.stats.invocations, end)
    assert.equal(stage.stats.completedChannelSimulations, end)
    assert.equal(stage.progress, end / gates.length)
  }
  await root.solveAsync()
  assert.deepEqual(completed, [1, 0, 3, 2, 4])
  const plans = root.stageOutput("TransientChannelSimulationPlanSolver").value
  const expected = fixture.getOutput()
  const output = root.getOutput()
  assert.deepEqual(output.channelSimulations, expected.channelSimulations)
  assert.deepEqual(
    progress.filter((message) => message.startsWith("Simulate ")),
    expected.channelSimulations.map(
      ({ name, capture }) =>
        `Simulate ${name} (${capture.probes.length} probes)`,
    ),
  )
  const stdout = root
    .stageOutput("ChannelTransientAnalysisSolver")
    .artifacts.filter(({ path }) => path.endsWith("ngspice.stdout.log"))
  assert.deepEqual(
    stdout.map(({ path }) => path),
    plans.map(
      ({ sections }) => `${sections.artifactPrefix}/solver/ngspice.stdout.log`,
    ),
  )
  assert.deepEqual(
    stdout.map(({ path }) => output.files[path]),
    plans.map((_, index) => `result ${index}`),
  )
})
