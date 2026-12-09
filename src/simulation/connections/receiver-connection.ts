import type { Connection } from "./connection"
import type { SourceContactId } from "./source-contact-id"
import type { ChannelSegment } from "./validate-channel-bridge"

/** One traversal step with its physical contacts. */
export type ReceiverConnection = Connection<SourceContactId, ChannelSegment>
