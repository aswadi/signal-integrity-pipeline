import type { cju } from "@tscircuit/circuit-json-util"
import type { SourceConnectionGroup } from "../connectivity/source-connection-group"
import type { CopperVia } from "../copper-geometry-types"
import type { SourceTraceId } from "../ids"

/** Read every declared via association for the pad-to-via net check. */
export function getViaMembers({
  db,
  via,
  traceMembers,
}: {
  db: ReturnType<typeof cju>
  via: CopperVia
  traceMembers: ReadonlyMap<SourceTraceId, SourceConnectionGroup>
}): SourceConnectionGroup {
  const members: SourceConnectionGroup = []
  if (via.sourceTraceId !== undefined)
    members.push(...(traceMembers.get(via.sourceTraceId) || []))
  if (via.pcbTraceId !== undefined) {
    const sourceTraceId = db.pcb_trace.get(via.pcbTraceId)?.source_trace_id
    if (sourceTraceId !== undefined && sourceTraceId !== via.sourceTraceId)
      members.push(...(traceMembers.get(sourceTraceId) || []))
  }
  if (via.sourceNetId !== undefined) members.push(via.sourceNetId)
  return members
}
