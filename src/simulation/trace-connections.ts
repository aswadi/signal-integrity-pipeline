import type { SourcePortId } from "../board"
import type { Contact } from "../model"
import type { Connection } from "./connections/connection"

/** Trace contacts with their corresponding graph vertices. */
export type TraceConnection<VertexId> = Connection<VertexId, Contact>

/** Project trace contacts onto graph vertices. */
export function connectTraces<VertexId>({
  traceContacts,
  getVertexId,
}: {
  traceContacts: readonly Contact[]
  getVertexId: (sourcePortId: SourcePortId) => VertexId
}): TraceConnection<VertexId>[] {
  return traceContacts.map((contacts) => ({
    fromVertexId: getVertexId(contacts.fromSourcePortId),
    toVertexId: getVertexId(contacts.toSourcePortId),
    evidence: contacts,
  }))
}
