import { MIN_WIRE_LENGTH_MM } from "../copper-geometry-wire"
import type { LongitudinalInterval } from "./longitudinal-interval"

/** Place handoffs inside overlapping coverage, returning none if a gap remains. */
export function findEdgeHandoffsMm({
  coverage,
  interval,
}: {
  coverage: LongitudinalInterval[]
  interval: LongitudinalInterval
}): number[] {
  const ordered = coverage.toSorted(
    (first, second) => first.startMm - second.startMm,
  )
  const handoffsMm: number[] = []
  let coveredToMm = interval.startMm
  let index = 0
  while (coveredToMm < interval.endMm - MIN_WIRE_LENGTH_MM) {
    let next: LongitudinalInterval | undefined
    while (
      index < ordered.length &&
      ordered[index].startMm <= coveredToMm + MIN_WIRE_LENGTH_MM
    ) {
      const candidate = ordered[index++]
      if (
        candidate.endMm <= coveredToMm ||
        (next && candidate.endMm <= next.endMm)
      )
        continue
      next = candidate
    }
    if (!next) return []
    if (coveredToMm > interval.startMm) {
      let previousMm = interval.startMm
      if (handoffsMm.length) previousMm = handoffsMm[handoffsMm.length - 1]
      handoffsMm.push((Math.max(previousMm, next.startMm) + coveredToMm) / 2)
    }
    coveredToMm = next.endMm
  }
  return handoffsMm
}
