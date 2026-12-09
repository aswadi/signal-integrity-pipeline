import type { Polygon } from "graphics-debug"
import type { PlanPolygon } from "../plan-visual-types"

/** Flatten hole rings into a nonzero SVG fill. Retraced bridges have no fill area. */
export function drawPlanPolygon(polygon: PlanPolygon): Polygon[] {
  const { holes, ...outline } = polygon
  if (!holes?.length) return [outline]
  const anchor = outline.points[0]
  const points = [...outline.points, anchor]
  for (const hole of holes) points.push(...hole, hole[0], anchor)
  return [
    { ...outline, points, stroke: "none" },
    { ...outline, fill: "none" },
    ...holes.map((ring) => ({ ...outline, points: ring, fill: "none" })),
  ]
}
