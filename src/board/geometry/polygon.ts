// Planar polygon helpers for copper pours, mm.
import type { Snapshot } from "../../kernel"
import type { CopperPoint as Point, CopperPolygon as Polygon } from "./types"

/** The minimum and maximum coordinates of a ring. */
type RingBounds = [minX: number, minY: number, maxX: number, maxY: number]

/** A ring's bounds and its edges bucketed into horizontal bands by y extent. */
interface RingIndex {
  box: RingBounds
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

const ringIndices = new WeakMap<Snapshot<Point[]>, RingIndex>()

/** The bounding box of a ring, cached with its band index. */
function indexRing(ring: Snapshot<Point[]>): RingIndex {
  const cached = ringIndices.get(ring)
  if (cached) return cached
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of ring) {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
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
  const index: RingIndex = {
    box: [minX, minY, maxX, maxY],
    bandHeight,
    bands,
  }
  ringIndices.set(ring, index)
  return index
}

/** The cached bounding box of a ring. */
export function getRingBounds(ring: Snapshot<Point[]>): RingBounds {
  return indexRing(ring).box
}

/** Even-odd point-in-ring test over only the edges whose y extent can cross the point's row. */
function inRing({
  point,
  ring,
}: {
  point: Snapshot<Point>
  ring: Snapshot<Point[]>
}): boolean {
  const { box, bandHeight, bands } = indexRing(ring)
  const [x, y] = point
  if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return false
  const band = getBand({
    y,
    minY: box[1],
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
  point: Snapshot<Point>
  polygon: Snapshot<Polygon>
}): boolean {
  if (!inRing({ point, ring: polygon[0] })) return false
  return !polygon.slice(1).some((ring) => inRing({ point, ring }))
}

/** Point in an enclosed opening, rather than outside the pour outline. */
export function polygonCutoutContains({
  point,
  polygon,
}: {
  point: Snapshot<Point>
  polygon: Snapshot<Polygon>
}): boolean {
  return (
    inRing({ point, ring: polygon[0] }) &&
    polygon.slice(1).some((ring) => inRing({ point, ring }))
  )
}
