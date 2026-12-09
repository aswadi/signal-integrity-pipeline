import type { SourcePortId } from "../../board"
import type { Channel, Contact } from "../../model"
import type { RequiredContacts } from "./required-contacts"

/** Keep the first receiver path or trace associated with each required physical contact. */
export function collectRequiredContacts({
  receiverPaths,
  traceContacts,
}: {
  receiverPaths: readonly Channel[]
  traceContacts: readonly Contact[]
}): RequiredContacts {
  const endpoints = new Map<SourcePortId, string>()
  for (const {
    fromSourcePortId,
    toSourcePortId,
    channelName,
  } of receiverPaths) {
    if (!endpoints.has(fromSourcePortId))
      endpoints.set(fromSourcePortId, channelName)
    if (!endpoints.has(toSourcePortId))
      endpoints.set(toSourcePortId, channelName)
  }
  for (const {
    fromSourcePortId,
    toSourcePortId,
    sourceTraceId,
  } of traceContacts) {
    if (!endpoints.has(fromSourcePortId))
      endpoints.set(fromSourcePortId, sourceTraceId)
    if (!endpoints.has(toSourcePortId))
      endpoints.set(toSourcePortId, sourceTraceId)
  }
  return endpoints
}
