import type { Point, Viewbox } from "graphics-debug"

/** Corners in winding order, without a duplicate closing vertex. */
/** @internal */
export function getBoxPoints({ minX, minY, maxX, maxY }: Viewbox): Point[] {
  return [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
  ]
}
