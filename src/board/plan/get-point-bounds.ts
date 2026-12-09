import type { Point, Viewbox } from "graphics-debug"

/** Bounds of points, or undefined when there are none. */
export function getPointBounds(points: readonly Point[]): Viewbox | undefined {
  if (!points.length) return
  let box = {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
  }
  for (const point of points)
    box = {
      minX: Math.min(box.minX, point.x),
      maxX: Math.max(box.maxX, point.x),
      minY: Math.min(box.minY, point.y),
      maxY: Math.max(box.maxY, point.y),
    }
  return box
}
