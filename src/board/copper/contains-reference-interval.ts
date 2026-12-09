import { MIN_WIRE_LENGTH_MM } from "../copper-geometry-wire"
import type { LongitudinalInterval } from "./longitudinal-interval"

/** Test containment of a section interval within one continuous reference range. */
export function containsReferenceInterval({
  coverage,
  interval,
}: {
  coverage: LongitudinalInterval
  interval: LongitudinalInterval
}): boolean {
  return (
    coverage.startMm <= interval.startMm + MIN_WIRE_LENGTH_MM &&
    coverage.endMm >= interval.endMm - MIN_WIRE_LENGTH_MM
  )
}
