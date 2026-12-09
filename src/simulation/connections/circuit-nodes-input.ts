import type { CircuitJson } from "../../board"
import type { Channel, Contact, Modeling } from "../../model"

/** Board, trace contacts, and source selectors for SPICE node resolution. */
export interface CircuitNodesInput {
  circuit: CircuitJson
  receiverPaths: readonly Channel[]
  traceContacts?: readonly Contact[]
  modeling: Modeling
}
