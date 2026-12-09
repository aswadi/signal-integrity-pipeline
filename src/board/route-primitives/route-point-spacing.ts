import type { Point } from "graphics-debug"

/** Closest spacing between distinct points, so glyphs never overlap their neighbours. */
export function routePointSpacing(points: readonly Point[]): number {
  let closest = Infinity
  for (const [i, a] of points.entries())
    for (const b of points.slice(i + 1)) {
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      if (distance > 1e-9) closest = Math.min(closest, distance)
    }
  return closest
}
