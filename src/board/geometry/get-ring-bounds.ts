import type { CopperPoint as Point } from "./types"

/** The minimum and maximum coordinates of a ring. */
type RingBounds = [minX: number, minY: number, maxX: number, maxY: number]

const ringBounds = new WeakMap<readonly Readonly<Point>[], RingBounds>()

/** Cache the bounds without building the containment index. */
export function getRingBounds(ring: readonly Readonly<Point>[]): RingBounds {
  const cached = ringBounds.get(ring)
  if (cached) return cached
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of ring) {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
  const bounds: RingBounds = [minX, minY, maxX, maxY]
  ringBounds.set(ring, bounds)
  return bounds
}
