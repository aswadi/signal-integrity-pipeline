import { test } from "bun:test"
import assert from "node:assert/strict"
import { cju } from "@tscircuit/circuit-json-util"
import { ChannelNetlistSolver } from "../../../src/simulation"
import { ChannelFixture } from "../../fixtures/channel-fixture"
import { fixturePortId } from "../../fixtures/channel-netlist"
import { routedVisualIbis } from "../../fixtures/routed-visual-fixture"
import { plannedExperiment } from "../../fixtures/signal-render"
import { inverterModelPath } from "../../fixtures/two-trace-plan-input"
import { renderCoreSignals } from "../../support/core-render"

test("a zero-ohm jumper joins its pads without shorting either routed trace", async () => {
  const circuitJson = await renderCoreSignals(
    <ChannelFixture route="series" seriesResistance="0" />,
  )
  const bindings = plannedExperiment({
    circuitJson,
    ibisSources: { [inverterModelPath]: routedVisualIbis },
  })
  assert.equal(bindings.traceContacts.length, 2)

  const solver = new ChannelNetlistSolver(bindings)
  solver.solve()

  const { nodeMap, electricalLines } = solver.getOutput().netlist!
  const db = cju(circuitJson)
  const [left, right] = [1, 2].map(
    (pin) => nodeMap[fixturePortId({ db, component: "RS", pin })],
  )
  assert.ok(left)
  assert.equal(left, right)
  for (const { fromSourcePortId, toSourcePortId } of bindings.traceContacts)
    assert.notEqual(nodeMap[fromSourcePortId], nodeMap[toSourcePortId])
  assert.ok(!electricalLines.some((line) => line.startsWith("RPHYSICAL")))
})
