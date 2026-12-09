import type { SourceTraceId } from "../../board"
import { formatMillimeters } from "./format-millimeters"
import type { TraceMeasure } from "./trace-measure"

/** Measure a set of trace IDs once, including when several receivers share copper. */
export function formatTotalLengthMm({
  sourceTraceIds,
  measures,
}: {
  sourceTraceIds: ReadonlySet<SourceTraceId>
  measures: ReadonlyMap<SourceTraceId, TraceMeasure>
}): string {
  let totalLengthMm = 0
  for (const sourceTraceId of sourceTraceIds)
    totalLengthMm += measures.get(sourceTraceId)?.lengthMm || 0
  return formatMillimeters(totalLengthMm)
}
