import { test } from "bun:test"
import assert from "node:assert/strict"
import { routedStage } from "../../../src/pipeline"
import { TransmissionLineRlgcSolver } from "../../../src/rlgc"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("reuses exact cross-sections across channel simulations", async () => {
  const { root } = await routedVisualFixture(2)
  const definition = root.pipelineDef.find(
    ({ solverName }) => solverName === "TransmissionLineRlgcSolver",
  )!
  const [replay] = definition.getConstructorParams(root)
  const Stage = routedStage(TransmissionLineRlgcSolver)
  const stage = new Stage(replay)
  stage.solve()

  const separate = stage.getConstructorParams()[0].experiments.map((input) => {
    const solver = new TransmissionLineRlgcSolver(input)
    solver.solve()
    return solver
  })
  assert.equal(stage.stats.uniqueSolveCount, 1)
  assert.equal(separate[0].stats.uniqueSolveCount, 1)
  assert.equal(separate[1].stats.uniqueSolveCount, 1)
  assert.deepEqual(
    stage.getOutput(),
    separate.map((solver) => solver.getOutput()),
  )
  assert.deepEqual(
    stage.getArtifacts(),
    separate.flatMap((solver) => solver.getArtifacts()),
  )
  assert.deepEqual(stage.visualize(), separate[1].visualize())

  const [{ experiments }] = stage.getConstructorParams()
  const resolutions = new Stage({
    experiments: [experiments[0], { ...experiments[1], panelsPerEdge: 6 }],
  })
  resolutions.solve()
  assert.equal(resolutions.stats.uniqueSolveCount, 2)
})
