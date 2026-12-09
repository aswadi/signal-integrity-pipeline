import type { SourcePortId } from "../../board"

/** The source contact IDs and the receiver paths or traces that require each contact. */
export type RequiredContacts = ReadonlyMap<SourcePortId, string>
