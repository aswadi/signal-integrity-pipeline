import type { DifferentialContacts } from "../differential-contacts"
import { getIdealGroupId } from "./get-ideal-group-id"
import type { IdealGroups } from "./ideal-groups"
import type { SourceContactId } from "./source-contact-id"

/** Groups reached by the declared contacts on the two differential legs. */
interface DifferentialGroups {
  positive: ReadonlySet<SourceContactId>
  negative: ReadonlySet<SourceContactId>
}

/** Find the differential leg groups before introducing passive bridges. */
export function resolveDifferentialGroups({
  contacts,
  groups,
}: {
  contacts: readonly DifferentialContacts[]
  groups: IdealGroups
}): DifferentialGroups[] {
  return contacts.map(({ positiveSourcePortIds, negativeSourcePortIds }) => ({
    positive: new Set(
      positiveSourcePortIds.map((sourcePortId) =>
        getIdealGroupId({ groups, sourcePortId }),
      ),
    ),
    negative: new Set(
      negativeSourcePortIds.map((sourcePortId) =>
        getIdealGroupId({ groups, sourcePortId }),
      ),
    ),
  }))
}
