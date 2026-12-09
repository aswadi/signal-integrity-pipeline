import { formatMillimeters } from "./format-millimeters"
import type { TraceMeasure } from "./trace-measure"

/** Join a route's dimensions, falling back to the route state without measurements. */
export function describeTrace(measure: TraceMeasure | undefined): string {
  if (!measure?.layers.size) return "routed"
  return `${[...measure.layers].join("/")}, ${formatMillimeters(measure.lengthMm)}`
}
