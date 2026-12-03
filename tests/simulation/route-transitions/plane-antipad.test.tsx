import { expect, test } from "bun:test"
import assert from "node:assert/strict"
import { cju } from "@tscircuit/circuit-json-util"
import { extractCopperGeometry } from "../../../src/board"
import { routeTransitions } from "../../../src/simulation"
import {
  CopperTrace,
  getCopperGeometryExtractionInput,
} from "../../fixtures/copper-geometry-board"
import { renderCoreBoard } from "../../support/core-render"

test("compares DDR3-sized via capacitance at two plane clearances", async () => {
  const results = []
  for (const clearanceMm of [0.3, 0.6]) {
    const circuit = await renderCoreBoard({
      tree: (
        <board
          width={12}
          height={8}
          layers={6}
          thickness={1}
          fabricatorPreset="jlcpcb_standard"
          pcbStyle={{ viaPadDiameter: 0.2, viaHoleDiameter: 0.1 }}
          routeRemaining={false}
          schematicDisabled
        >
          <net name="GND" />
          <net name="SIGNAL" />
          <CopperTrace
            name="DDR"
            endLayer="bottom"
            width={0.1}
            points={[{ x: 4, y: 0, via: true, toLayer: "bottom" }]}
          />
          <copperpour connectsTo="net.GND" layer="inner1" unbroken />
          <copperpour connectsTo="net.GND" layer="inner4" unbroken />
          <cutout shape="circle" radius={clearanceMm / 2} />
        </board>
      ),
    })
    const db = cju([...circuit])
    const { copperScope } = getCopperGeometryExtractionInput({ circuit })
    const geometry = extractCopperGeometry({ circuit, copperScope })
    const [via] = db.pcb_via.list()
    const ground = db.source_net.getWhere({ name: "GND" })
    assert(ground && via)
    assert.equal(via.outer_diameter, 0.2)
    assert.equal(via.hole_diameter, 0.1)
    assert.deepEqual(
      geometry.pours.map(({ polygon }) => polygon.length),
      [2, 2],
      "both planes have a cutout",
    )
    const { records } = routeTransitions({
      circuit,
      scope: copperScope,
      geometry,
      endpoint: ({ wire }) => wire.layer,
      groundPort: ground.source_net_id,
    })
    const transition = records.find(({ kind }) => kind === "via")
    assert(transition?.capacitanceF)
    const { copperLayers, viaPlatingMm, relativePermittivity } =
      geometry.stackup
    const bottom = copperLayers[0]
    const top = copperLayers.at(-1)!
    const heightMm =
      (top.zMinMm + top.zMaxMm - bottom.zMinMm - bottom.zMaxMm) / 2
    const barrelDiameterMm = via.hole_diameter + 2 * viaPlatingMm!
    // Concentric coax, with the given plane opening as the shield diameter.
    const coaxFemtofarads =
      (2 * Math.PI * 8.8541878128 * relativePermittivity! * heightMm) /
      Math.log(clearanceMm / barrelDiameterMm)
    results.push({
      clearanceMm,
      stampedFemtofarads: transition.capacitanceF * 1e15,
      coaxFemtofarads,
    })
  }
  expect(
    results.map(
      ({ clearanceMm, stampedFemtofarads, coaxFemtofarads }) =>
        `${clearanceMm} mm: ${stampedFemtofarads.toFixed(1)} fF stamped, ${coaxFemtofarads.toFixed(1)} fF coax`,
    ),
  ).toMatchInlineSnapshot(`
    [
      "0.3 mm: 218.1 fF stamped, 297.4 fF coax",
      "0.6 mm: 218.1 fF stamped, 158.5 fF coax",
    ]
  `)
})
