import {
  BooleanOperations,
  type Box,
  Polygon as CopperPolygon,
  type Face,
} from "@flatten-js/core"
import type { PlanPolygon } from "../plan-visual-types"
import { getPlanPolygonOutline } from "./get-plan-polygon-outline"

/** Clip board geometry to the window before converting it to graphics primitives. */
/** @internal */
export function clipPlanPolygons<Mark extends PlanPolygon>({
  polygons,
  crop,
}: {
  polygons: Mark[]
  crop?: Box
}): Mark[] {
  if (!crop) return polygons
  const window = new CopperPolygon(crop)
  return polygons.flatMap((polygon) => {
    const shape = getPlanPolygonOutline(polygon)
    if (crop.not_intersect(shape.box)) return []
    if (crop.contains(shape.box)) return [polygon]
    return BooleanOperations.intersect(shape, window)
      .splitToIslands()
      .map((island) => {
        const [outer, ...holes] = island.faces as Iterable<Face>
        return {
          ...polygon,
          points: outer.vertices,
          holes: holes.map((hole) => hole.vertices),
        }
      })
  })
}
