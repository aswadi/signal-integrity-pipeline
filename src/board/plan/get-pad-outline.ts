import type { Polygon as CopperPolygon } from "@flatten-js/core"
import {
  type CircuitJsonUtilObjects,
  getPlatedHolePolygon,
  getSmtPadPolygon,
} from "@tscircuit/circuit-json-util"
import type { PcbPlatedHole, PcbSmtPad } from "circuit-json"

/** Board pad records of either technology. */
type PlanPad = PcbSmtPad | PcbPlatedHole

/** Reuse the native PCB outline and the owning rotation for footprint-local polygon pads. */
export function getPadOutline({
  db,
  pad,
}: {
  db: CircuitJsonUtilObjects
  pad: PlanPad
}): CopperPolygon {
  if (pad.type === "pcb_smtpad") return getSmtPadPolygon(pad)
  const component = db.pcb_component.get(pad.pcb_component_id || "")
  return getPlatedHolePolygon(pad, component?.rotation)
}
