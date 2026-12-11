import {
  Point as CopperPoint,
  Polygon as CopperPolygon,
} from "@flatten-js/core"
import type { PlanPolygon } from "../plan-visual-types"

/** Rebuild a copper polygon with the outside ring and all clearance holes. */
/** @internal */
export function getPlanPolygonOutline(polygon: PlanPolygon): CopperPolygon {
  const outline = new CopperPolygon(polygon.points.map(({ x, y }) => [x, y]))
  for (const hole of polygon.holes || [])
    outline.addFace(hole.map(({ x, y }) => new CopperPoint(x, y)))
  return outline
}
