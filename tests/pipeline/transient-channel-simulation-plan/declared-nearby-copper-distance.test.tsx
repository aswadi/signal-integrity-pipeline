import { test } from "bun:test"
import assert from "node:assert/strict"
import { cju } from "@tscircuit/circuit-json-util"
import { TransientChannelSimulationPlanSolver } from "../../../src/pipeline"
import { DaisyChainFixture } from "../../fixtures/daisy-chain-fixture"
import { assertPlanDrawingSnapshot } from "../../fixtures/plan-drawing-snapshot"
import { routedVisualIbis } from "../../fixtures/routed-visual-fixture"
import { renderSignals } from "../../fixtures/signal-render"

test.failing(
  "a declared nearby copper inclusion distance scopes the plan",
  async () => {
    const circuitJson = await renderSignals({
      expectedErrors: ["pcb_port_not_connected_error"],
      tree: (
        <DaisyChainFixture
          routeFinalLeg
          boardWidthMm={100}
          nearbyCopperInclusionDistance="1mm"
        >
          <via
            pcbX={30}
            pcbY={0}
            fromLayer="top"
            toLayer="bottom"
            connectsTo="net.GND"
          />
        </DaisyChainFixture>
      ),
    })
    const db = cju([...circuitJson])
    const simulation = db.simulation_pcb_transient_channel_simulation.list()[0]
    const pcbVia = db.pcb_via.getWhere({ x: 30 })
    assert.ok(pcbVia)
    const solver = new TransientChannelSimulationPlanSolver({
      circuitJson,
      ibisSources: { "models/sn74lvc1g04.ibs": routedVisualIbis },
    })
    solver.solve()
    assertPlanDrawingSnapshot({
      drawing: solver.visualize(),
      module: "pipeline/transient-channel-simulation-plan",
      name: "declared-nearby-copper-distance",
      caption:
        "The simulation declares a 1 mm nearby copper inclusion distance. The search envelope should stop 1 mm from the channel and leave the ground via at x = 30 mm out of scope.",
    })
    assert.equal(simulation.nearby_copper_inclusion_distance, 1)
    const { copperScope } = solver.getOutput().value[0].sections
    assert.equal(copperScope.nearbyGapMm, 1)
    assert.ok(!copperScope.extractedPcbViaIds.includes(pcbVia.pcb_via_id))
  },
)
