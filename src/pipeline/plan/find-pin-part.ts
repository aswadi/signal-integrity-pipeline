import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { SourcePortId } from "../../board"

/** Get the part record from the source pin, even without a board pad. */
export function findPinPart({
  sourcePortId,
  db,
}: {
  sourcePortId: SourcePortId
  db: CircuitJsonUtilObjects
}): ReturnType<CircuitJsonUtilObjects["source_component"]["get"]> {
  return db.source_component.get(
    db.source_port.get(sourcePortId)?.source_component_id || "",
  )
}
