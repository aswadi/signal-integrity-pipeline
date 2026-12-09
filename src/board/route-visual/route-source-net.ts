import type { SourceNetId, SourcePortId, SourceTraceId } from "../ids"

/** Selected source traces grouped with their electrically connected IDs. */
export interface RouteSourceNet {
  ids: Set<SourcePortId | SourceNetId | SourceTraceId>
  sources: SourceTraceId[]
  firstSourceTraceId: SourceTraceId
}
