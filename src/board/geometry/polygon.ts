// Planar polygon helpers for copper pours, mm.
import type { CopperPoint as Point } from "./types"

/** The minimum and maximum coordinates of a ring. */
type RingBounds = [minX: number, minY: number, maxX: number, maxY: number]

/** A ring's edges bucketed into horizontal bands by y extent. */
interface RingIndex {
  bandHeight: number
  /** Indices i of edges (ring[i], ring[i - 1]) whose y extent touches each band. */
  bands: number[][]
}

/** Edges per band on average; small rings keep a single band. */
const EDGES_PER_BAND = 8

/** The band holding a y coordinate, clamped to the ring's extent. */
function getBand({
  y,
  minY,
  bandHeight,
  bandCount,
}: {
  y: number
  minY: number
  bandHeight: number
  bandCount: number
}): number {
  return Math.min(
    bandCount - 1,
    Math.max(0, Math.floor((y - minY) / bandHeight)),
  )
}

const ringBounds = new WeakMap<readonly Readonly<Point>[], RingBounds>()
const ringIndices = new WeakMap<readonly Readonly<Point>[], RingIndex>()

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

/** Build the edge bands on the first containment query inside the ring's bounds. */
function indexRing(ring: readonly Readonly<Point>[]): RingIndex {
  const cached = ringIndices.get(ring)
  if (cached) return cached
  const [, minY, , maxY] = getRingBounds(ring)
  const bandCount = Math.max(1, Math.floor(ring.length / EDGES_PER_BAND))
  const bandHeight = (maxY - minY) / bandCount || 1
  const bands: number[][] = Array.from({ length: bandCount }, () => [])
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const yMin = Math.min(ring[i][1], ring[j][1])
    const yMax = Math.max(ring[i][1], ring[j][1])
    const low = getBand({ y: yMin, minY, bandHeight, bandCount })
    const high = getBand({ y: yMax, minY, bandHeight, bandCount })
    for (let band = low; band <= high; band++) bands[band].push(i)
  }
  const index: RingIndex = { bandHeight, bands }
  ringIndices.set(ring, index)
  return index
}

/** Even-odd point-in-ring test over only the edges whose y extent can cross the point's row. */
function inRing({
  point,
  ring,
}: {
  point: Readonly<Point>
  ring: readonly Readonly<Point>[]
}): boolean {
  const [minX, minY, maxX, maxY] = getRingBounds(ring)
  const [x, y] = point
  if (x < minX || y < minY || x > maxX || y > maxY) return false
  const { bandHeight, bands } = indexRing(ring)
  const band = getBand({
    y,
    minY,
    bandHeight,
    bandCount: bands.length,
  })
  let inside = false
  for (const i of bands[band]) {
    const a = ring[i]
    const b = ring[(i || ring.length) - 1]
    if (
      a[1] > y !== b[1] > y &&
      x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside
  }
  return inside
}
/** Point in outer ring and in no cutout. */
export function polygonContains({
  point,
  polygon,
}: {
  point: Readonly<Point>
  polygon: readonly (readonly Readonly<Point>[])[]
}): boolean {
  if (!inRing({ point, ring: polygon[0] })) return false
  return !polygon.slice(1).some((ring) => inRing({ point, ring }))
}

/** Point in an enclosed opening, rather than outside the pour outline. */
export function polygonCutoutContains({
  point,
  polygon,
}: {
  point: Readonly<Point>
  polygon: readonly (readonly Readonly<Point>[])[]
}): boolean {
  return (
    inRing({ point, ring: polygon[0] }) &&
    polygon.slice(1).some((ring) => inRing({ point, ring }))
  )
}
