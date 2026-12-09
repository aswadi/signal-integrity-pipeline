import type { Contact } from "../../model"
import { fail } from "../diagnostics"

/** Report an extracted trace that has an ideal connection between its contacts. */
export function failShortedTrace({
  contacts,
  reason,
}: {
  contacts: Contact
  reason: string
}): never {
  return fail(
    "channel_short",
    `${contacts.sourceTraceId}: ${contacts.fromSourcePortId} and ${contacts.toSourcePortId} ${reason}`,
    {
      subjects: [
        contacts.sourceTraceId,
        contacts.fromSourcePortId,
        contacts.toSourcePortId,
      ].map((id) => ({ kind: "record", id })),
    },
  )
}
