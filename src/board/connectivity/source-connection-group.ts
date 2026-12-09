import type { SourceNetId, SourcePortId } from "../ids"

/** Ids the board wires together through a trace or a part's internally connected pins. */
export type SourceConnectionGroup = Array<SourcePortId | SourceNetId>
