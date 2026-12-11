import { test } from "bun:test"
import assert from "node:assert/strict"
import { Ddr3Signals } from "../../../examples/routed/ddr3-signals"
import { ChannelNetlistSolver } from "../../../src/simulation"
import { plannedExperiment } from "../../fixtures/signal-render"
import {
  loadVendorModel,
  vendorAvailable,
  vendorModels,
} from "../../fixtures/vendor-models"
import { renderCoreSignals } from "../../support/core-render"

const { am335x, ddr3 } = vendorModels
/** One bit at the 800 Mbps strobe rate. */
const STROBE_UNIT_INTERVAL_SECONDS = 1.25e-9
const modelsAvailable =
  vendorAvailable(am335x.file) && vendorAvailable(ddr3.file)

test.skipIf(!modelsAvailable)(
  "compiles both DDR3 write strobe legs at 800 Mbps",
  async () => {
    const circuitJson = await renderCoreSignals(
      <Ddr3Signals addr-cmd={false} />,
    )
    const ibisSources = Object.fromEntries(
      await Promise.all(
        [am335x, ddr3].map(async (model) => [
          `models/${model.file}`,
          await loadVendorModel(model),
        ]),
      ),
    )
    const bindings = plannedExperiment({ circuitJson, ibisSources })
    const solver = new ChannelNetlistSolver(bindings)
    solver.solve()
    const { models } = solver.getOutput().netlist!
    const strobeTails = models[0].metadata.switchingTails?.filter(
      ({ physicalPin }) => physicalPin === "P1" || physicalPin === "P2",
    )
    assert.deepEqual(
      strobeTails
        ?.map(({ physicalPin, edge }) => `${physicalPin} ${edge}`)
        .sort(),
      ["P1 falling", "P1 rising", "P2 falling", "P2 rising"],
    )
    assert.ok(
      strobeTails?.every(
        ({ cutoffTimeSeconds }) =>
          cutoffTimeSeconds < STROBE_UNIT_INTERVAL_SECONDS,
      ),
    )
  },
)
