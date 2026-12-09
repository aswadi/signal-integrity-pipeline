import type { Point } from "graphics-debug"

/** Number of vertices for each round marking. */
const RING_VERTEX_COUNT = 24

/** Board-aligned circle points used for the filled ring and its white center. */
export function buildRing({
  center,
  radiusMm,
}: {
  center: Point
  radiusMm: number
}): Point[] {
  return Array.from({ length: RING_VERTEX_COUNT }, (_, i) => {
    const angle = (i * Math.PI * 2) / RING_VERTEX_COUNT
    return {
      x: center.x + radiusMm * Math.cos(angle),
      y: center.y + radiusMm * Math.sin(angle),
    }
  })
}
