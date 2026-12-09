import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedStageSolver } from "../../../src/pipeline"
import { TransmissionLineRlgcSolver } from "../../../src/rlgc"
import { routedVisualFixture } from "../../fixtures/routed-visual"

test("reuses exact cross-sections across channel simulations", async () => {
  const { root } = await routedVisualFixture(2)
  const definition = root.pipelineDef.find(
    ({ solverName }) => solverName === "TransmissionLineRlgcSolver",
  )!
  const [inputs] = definition.getConstructorParams(root)
  const stage = new RoutedStageSolver({
    inputs,
    solverClass: TransmissionLineRlgcSolver,
  })
  stage.solve()

  const separate = stage.getConstructorParams()[0].map((input) => {
    const solver = new TransmissionLineRlgcSolver(input)
    solver.solve()
    return solver
  })
  assert.equal(stage.stats.uniqueSolveCount, 1)
  assert.equal(separate[0].stats.uniqueSolveCount, 1)
  assert.equal(separate[1].stats.uniqueSolveCount, 1)
  assert.deepEqual(stage.getOutput(), {
    value: separate.map((solver) => solver.getOutput().value),
    artifacts: separate.flatMap((solver) => solver.getOutput().artifacts),
  })
  assert.deepEqual(stage.visualize(), separate[1].visualize())

  const resolutions = new RoutedStageSolver({
    inputs: [inputs[0], { ...inputs[1], panelsPerEdge: 6 }],
    solverClass: TransmissionLineRlgcSolver,
  })
  resolutions.solve()
  assert.equal(resolutions.stats.uniqueSolveCount, 2)
})
