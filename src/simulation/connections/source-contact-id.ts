import type { SourceNetId, SourcePortId } from "../../board"

/** Source IDs which may resolve to a SPICE node name. */
export type SourceContactId = SourcePortId | SourceNetId
