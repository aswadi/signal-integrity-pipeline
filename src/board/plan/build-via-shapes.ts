import type { Polygon } from "graphics-debug"
import { type PlanVisualScene, planColors } from "../plan-visual-types"
import { buildRing } from "./build-ring"

/** Draw both explicit vias and inline route vias without duplicate holes. */
export function buildViaShapes({
  db,
  copperScope,
  unitMm,
}: Pick<PlanVisualScene, "db" | "copperScope"> & {
  unitMm: number
}): Polygon[] {
  const extractedPcbViaIds = new Set(copperScope?.extractedPcbViaIds)
  const boardVias = db.pcb_via.list().map((via) => ({
    ...via,
    label: `Via ${via.pcb_via_id} · ${via.layers.join("–")}`,
    isInScope: extractedPcbViaIds.has(via.pcb_via_id),
  }))
  const positions = new Set(boardVias.map(({ x, y }) => `${x},${y}`))
  const nearby = new Set(copperScope?.extractedPcbTraceIds)
  const routeVias = db.pcb_trace.list().flatMap((trace) =>
    trace.route.flatMap((point) => {
      if (point.route_type !== "via") return []
      const key = `${point.x},${point.y}`
      if (positions.has(key)) return []
      positions.add(key)
      return [
        {
          ...point,
          outer_diameter: point.outer_diameter || unitMm * 2,
          hole_diameter: point.hole_diameter || unitMm,
          isInScope: nearby.has(trace.pcb_trace_id),
          label: `Route via · ${point.from_layer}–${point.to_layer}`,
        },
      ]
    }),
  )
  return [...boardVias, ...routeVias].flatMap((via) => {
    let fill = "#64748b"
    if (via.isInScope) fill = planColors.scope
    return [
      {
        points: buildRing({ center: via, radiusMm: via.outer_diameter / 2 }),
        fill,
        stroke: "#334155",
        strokeWidth: unitMm * 0.18,
        label: via.label,
        layer: "copper",
      },
      {
        points: buildRing({ center: via, radiusMm: via.hole_diameter / 2 }),
        fill: "#fff",
        stroke: "none",
        label: via.label,
        layer: "copper",
      },
    ]
  })
}
