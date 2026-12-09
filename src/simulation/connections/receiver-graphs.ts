import type { IdealConnectivity } from "../ideal-connectivity"
import type { ConnectionGraph } from "./connection-graph"
import type { ReceiverConnection } from "./receiver-connection"
import type { SourceContactId } from "./source-contact-id"
import type { ChannelSegment } from "./validate-channel-bridge"

/** The routed and permissive receiver graphs and the ideal groups they project. */
export interface ReceiverGraphs extends IdealConnectivity {
  physical: ConnectionGraph<SourceContactId, ChannelSegment>
  ideal: ConnectionGraph<SourceContactId, ChannelSegment>
  channelConnections: readonly ReceiverConnection[]
}
