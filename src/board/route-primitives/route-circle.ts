import type { Point } from "graphics-debug"

/** Resolve a full cycle into 24 points for consistent via and pin outlines. */
const CIRCLE_SEGMENTS = 24

/** A closed circle outline as polygon points. */
export function routeCircle({
  center,
  radius,
}: {
  center: Point
  radius: number
}): Point[] {
  return Array.from(
    {
      length: CIRCLE_SEGMENTS,
    },
    (_, i) => ({
      x: center.x + radius * Math.cos((i * Math.PI) / (CIRCLE_SEGMENTS / 2)),
      y: center.y + radius * Math.sin((i * Math.PI) / (CIRCLE_SEGMENTS / 2)),
    }),
  )
}
