import { test } from "bun:test"
import assert from "node:assert/strict"
import { RoutedStageSolver } from "../../../src/pipeline"
import {
  type TransmissionLineRlgcInput,
  TransmissionLineRlgcSolver,
} from "../../../src/rlgc"
import { renderTransmissionLineRlgcInput } from "../../fixtures/transmission-line-rlgc"

test("the routed field stage constructs and steps the supplied subclass", async () => {
  const input = await renderTransmissionLineRlgcInput()
  let constructed = 0
  let stepped = 0

  class TrackingSolver extends TransmissionLineRlgcSolver {
    /** Count each channel solver constructed by the stage. */
    constructor(input: TransmissionLineRlgcInput) {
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
