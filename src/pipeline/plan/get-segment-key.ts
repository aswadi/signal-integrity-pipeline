import type { PlanPathSegment } from "./visual-topology"

/** An orientation-independent key for one path segment. */
export function getSegmentKey(segment: PlanPathSegment): string {
  if (segment.kind === "trace") return segment.sourceTraceId
  return [
    segment.kind,
    ...[segment.fromSourcePortId, segment.toSourcePortId].sort(),
  ].join(" ")
}
