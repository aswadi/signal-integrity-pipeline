import type { SourceNetId, SourcePortId } from "../board"
import type { InspectedPin } from "../buffers"
import type { Scope } from "../model"

/** Copper scope, retained source IDs and the pins needed inside the scope. */
export interface ScopedSignalPins {
  copperScope: Scope
  retained: ReadonlySet<SourcePortId | SourceNetId>
  pins: Map<SourcePortId, InspectedPin>
}
