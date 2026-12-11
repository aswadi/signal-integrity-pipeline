import type { SourcePortId } from "../board"
import type { Contact, Modeling, Scope } from "../model"

/** Private channel simulation planning settings derived from the board and selected IBIS buffers. */
export type NumericalSettings = Modeling & {
  traceContacts: Contact[]
  channelReference: { sourcePortId: SourcePortId }
  copperScope: Scope
}
