import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { SourcePortId } from "../../board"
import { findPinPart } from "./find-pin-part"

/** Name the series part using its component record. */
export function describeSeriesPart({
  fromSourcePortId,
  db,
}: {
  fromSourcePortId: SourcePortId
  db: CircuitJsonUtilObjects
}): string {
  const part = findPinPart({ sourcePortId: fromSourcePortId, db })
  if (!part?.name) return "part"
  if (part.ftype === "simple_resistor") return `resistor ${part.name}`
  if (part.ftype === "simple_capacitor") return `capacitor ${part.name}`
  if (part.ftype === "simple_inductor") return `inductor ${part.name}`
  return `part ${part.name}`
}
