import { Line, Point, Vector } from "@flatten-js/core"
import { getTraceSegmentPolygon } from "@tscircuit/circuit-json-util"
import type { LongitudinalInterval } from "./copper/longitudinal-interval"
import type { ReferencePour, TraceWire } from "./copper-geometry-types"
import { MIN_WIRE_LENGTH_MM } from "./copper-geometry-wire"
import type { CopperPoint } from "./geometry/types"

/** Limit edge references to the local neighborhood of ordinary board thicknesses. */
export const MAX_REFERENCE_EDGE_DISTANCE_MM = 2

/** Intersect a wire's axis with the capsule of points within range of one edge. */
function getEdgeInterval({
  line,
  direction,
  startPoint,
  endPoint,
  lateralLimitMm,
}: {
  line: Line
  direction: TraceWire["direction"]
  startPoint: Readonly<CopperPoint>
  endPoint: Readonly<CopperPoint>
  lateralLimitMm: number
}): LongitudinalInterval | undefined {
  const capsule = getTraceSegmentPolygon(
    { x: startPoint[0], y: startPoint[1] },
    { x: endPoint[0], y: endPoint[1] },
    lateralLimitMm * 2,
  )
  const positionsMm = line
    .intersect(capsule)
    .map(({ x, y }) => x * direction[0] + y * direction[1])
  if (positionsMm.length < 2) return undefined
  return { startMm: Math.min(...positionsMm), endMm: Math.max(...positionsMm) }
}

/** Coverage depends only on the wire, the pour and their vertical gap, so it is reused across intervals. */
const edgeCoverageCache = new WeakMap<
  TraceWire,
  WeakMap<ReferencePour, Map<number, LongitudinalInterval[]>>
>()

/** Ranges where a pour's edge is within the combined lateral and vertical limit. */
export function getEdgeCoverage({
  wire,
  pour,
  verticalGapMm,
}: {
  wire: TraceWire
  pour: ReferencePour
  verticalGapMm: number
}): LongitudinalInterval[] {
  let byPour = edgeCoverageCache.get(wire)
  if (!byPour) {
    byPour = new WeakMap()
    edgeCoverageCache.set(wire, byPour)
  }
  let byGap = byPour.get(pour)
  if (!byGap) {
    byGap = new Map()
    byPour.set(pour, byGap)
  }
  let coverage = byGap.get(verticalGapMm)
  if (!coverage) {
    coverage = computeEdgeCoverage({ wire, pour, verticalGapMm })
    byGap.set(verticalGapMm, coverage)
  }
  return coverage
}

/** Ranges where a pour's edge is within the combined lateral and vertical limit. */
function computeEdgeCoverage({
  wire,
  pour,
  verticalGapMm,
}: {
  wire: TraceWire
  pour: ReferencePour
  verticalGapMm: number
}): LongitudinalInterval[] {
  if (verticalGapMm >= MAX_REFERENCE_EDGE_DISTANCE_MM) return []
  const lateralLimitMm = Math.sqrt(
    MAX_REFERENCE_EDGE_DISTANCE_MM ** 2 - verticalGapMm ** 2,
  )
  const [x, y] = wire.direction
  const [originX, originY] = wire.startPoint
  // Every capsule point lies within lateralLimitMm of its edge; twice that keeps the skip exact.
  const skipOffsetMm = 2 * lateralLimitMm
  const line = new Line(new Point(...wire.startPoint), new Vector(-y, x))
  const edgeIntervals = pour.polygon
    .flatMap((ring) =>
      ring.flatMap((startPoint, index) => {
        const endPoint = ring[(index + 1) % ring.length]
        const startOffsetMm =
          -(startPoint[0] - originX) * y + (startPoint[1] - originY) * x
        const endOffsetMm =
          -(endPoint[0] - originX) * y + (endPoint[1] - originY) * x
        if (
          (startOffsetMm > skipOffsetMm && endOffsetMm > skipOffsetMm) ||
          (startOffsetMm < -skipOffsetMm && endOffsetMm < -skipOffsetMm)
        )
          return []
        const edgeInterval = getEdgeInterval({
          line,
          direction: wire.direction,
          startPoint,
          endPoint,
          lateralLimitMm,
        })
        if (!edgeInterval) return []
        return [edgeInterval]
      }),
    )
    .sort((first, second) => first.startMm - second.startMm)
  const coverage: LongitudinalInterval[] = []
  for (const edgeInterval of edgeIntervals) {
    const previous = coverage.at(-1)
    if (
      !previous ||
      edgeInterval.startMm > previous.endMm + MIN_WIRE_LENGTH_MM
    ) {
      coverage.push(edgeInterval)
      continue
    }
    coverage[coverage.length - 1] = {
      ...previous,
      endMm: Math.max(previous.endMm, edgeInterval.endMm),
    }
  }
  return coverage
}
