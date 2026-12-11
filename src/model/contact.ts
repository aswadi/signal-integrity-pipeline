import type { SourcePort, SourceTrace } from "circuit-json"

/** One physical conductor removed from ideal connectivity for routed extraction. */
export interface Contact {
  readonly sourceTraceId: SourceTrace["source_trace_id"]
  readonly fromSourcePortId: SourcePort["source_port_id"]
  readonly toSourcePortId: SourcePort["source_port_id"]
}
