import type { SourcePort, SourceTrace } from "circuit-json"

/** One driver-to-receiver path; `sourceTraceIds` lists its routed traces in path order. */
export interface Channel {
  readonly channelName: string
  readonly sourceTraceId: SourceTrace["source_trace_id"]
  readonly fromSourcePortId: SourcePort["source_port_id"]
  readonly toSourcePortId: SourcePort["source_port_id"]
  readonly sourceTraceIds?: readonly SourceTrace["source_trace_id"][]
}
