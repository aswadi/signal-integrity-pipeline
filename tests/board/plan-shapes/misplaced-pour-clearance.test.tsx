import { test } from "bun:test"
import assert from "node:assert/strict"
import { Box } from "@flatten-js/core"
import { cju } from "@tscircuit/circuit-json-util"
import { type AnyCircuitElement, pcb_copper_pour } from "circuit-json"
import { clipPlanPolygons } from "../../../src/board/plan/clip-plan-polygons"
import { getBoxPoints } from "../../../src/board/plan/get-box-points"
import { getPlanPolygonOutline } from "../../../src/board/plan/get-plan-polygon-outline"
import { buildBoardShapes } from "../../../src/board/plan-shapes"
import { renderCoreBoard } from "../../support/core-render"

test("draws and crops copper with a misplaced clearance ring", async () => {
  const pourBounds = { minX: -4, minY: -4, maxX: 4, maxY: 4 }
  const clearanceBounds = { minX: -2.5, minY: -2, maxX: 2.5, maxY: 2 }
  const board = { minX: -10, minY: -10, maxX: 10, maxY: 10 }
  const circuit = await renderCoreBoard({
    tree: (
      <board width={20} height={20} schematicDisabled>
        <net name="GND" />
        <copperpour
          connectsTo="net.GND"
          layer="bottom"
          outline={getBoxPoints(pourBounds)}
          clearance={0}
        />
        <cutout shape="polygon" points={getBoxPoints(clearanceBounds)} />
      </board>
    ),
  })
  const [pour] = cju(circuit).pcb_copper_pour.list()
  assert(pour?.shape === "brep")
  const [clearance] = pour.brep_shape.inner_rings
  assert(clearance)

  // Core clips cutouts during generation. Move the generated clearance to
  // reproduce the misgrouped ring that can appear in a board import.
  const placements = [
    {
      offsetX: 5.5,
      crop: new Box(-2, -1, 5, 4),
      expected: new Box(-2, -1, 4, 4),
    },
    { offsetX: 7.5, expected: new Box(-4, -4, 4, 4) },
  ]
  for (const { offsetX, crop, expected } of placements) {
    const imported = pcb_copper_pour.parse({
      ...pour,
      brep_shape: {
        ...pour.brep_shape,
        inner_rings: [
          {
            vertices: clearance.vertices.map(({ x, y }) => ({
              x: x + offsetX,
              y: y + 4,
            })),
          },
        ],
      },
    })
    const db = cju(
      circuit.map((record): AnyCircuitElement => {
        if (record === pour) return imported
        return record
      }),
    )
    const pours = buildBoardShapes({
      db,
      board,
      active: new Set(),
      ports: new Map(),
      unitMm: 1,
    }).filter(({ layer }) => layer === "pours")
    const [outline, ...additional] = clipPlanPolygons({ polygons: pours, crop })
    assert(outline)
    assert.equal(additional.length, 0)
    assert.equal(outline.holes?.length, 0)
    const shape = getPlanPolygonOutline(outline)
    assert.deepEqual(shape.box, expected)
    assert.equal(shape.area(), expected.width * expected.height)
  }
})
