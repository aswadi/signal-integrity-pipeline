import type { SourceContactId } from "./source-contact-id"

/** Each source port or net's representative under ideal connectivity. */
export type IdealGroups = ReadonlyMap<SourceContactId, SourceContactId>
