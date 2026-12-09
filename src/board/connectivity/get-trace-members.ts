import type { SourceTrace } from "../schema"
import type { SourceConnectionGroup } from "./source-connection-group"

/** Read the ports and nets declared on a source trace. */
export function getTraceMembers(trace: SourceTrace): SourceConnectionGroup {
  return [
    ...trace.connected_source_port_ids,
    ...(trace.connected_source_net_ids || []),
  ]
}
