import type { SourcePortId } from "../../board"
import type { IdealGroups } from "./ideal-groups"
import type { SourceContactId } from "./source-contact-id"

/** Resolve a source contact to its group, retaining the contact when it is isolated. */
export function getIdealGroupId({
  groups,
  sourcePortId,
}: {
  groups: IdealGroups
  sourcePortId: SourcePortId
}): SourceContactId {
  return groups.get(sourcePortId) ?? sourcePortId
}
