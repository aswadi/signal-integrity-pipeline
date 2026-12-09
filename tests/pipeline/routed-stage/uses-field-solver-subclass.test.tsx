import { test } from "bun:test"
import assert from "node:assert/strict"
import type { Experiment } from "../../../src/model"
import { RoutedStageSolver } from "../../../src/pipeline"
import { TransmissionLineRlgcSolver } from "../../../src/rlgc"
import { renderTransmissionLineExperiment } from "../../fixtures/transmission-line-rlgc"

test("the routed field stage constructs and steps the supplied subclass", async () => {
  const input = await renderTransmissionLineExperiment()
  let constructed = 0
  let stepped = 0

  class TrackingSolver extends TransmissionLineRlgcSolver {
    /** Count each channel solver constructed by the stage. */
    constructor(input: Experiment) {
      super(input)
      constructed++
    }

    /** Count subclass steps while performing the real field calculations. */
    override _step(): void {
      stepped++
      super._step()
    }
  }

  const stage = new RoutedStageSolver({
    inputs: [input, input],
    solverClass: TrackingSolver,
  })
  stage.solve()
  assert.equal(stage.getSolverName(), TrackingSolver.name)
  assert.equal(constructed, 2)
  assert.equal(stepped, stage.iterations)
  assert.equal(stage.getOutput().value.length, 2)
})
