import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { PassiveBridge } from "../../board"
import type { Modeling } from "../../model"
import { isZeroOhmResistor } from "./is-zero-ohm-resistor"
import { passiveSelectionComponents } from "./passive-selection-components"

/** @internal Find selected two-terminal shorts whose built-in model is used. */
export function selectedPassiveShorts({
  db,
  modeling,
}: {
  db: CircuitJsonUtilObjects
  modeling: Modeling
}): PassiveBridge[] {
  const components = db.source_component.list()
  return (modeling.passiveComponents ?? []).flatMap(
    (selection): PassiveBridge[] => {
      const selected = passiveSelectionComponents({ components, selection })
      if (selected.length !== 1 || !isZeroOhmResistor(selected[0])) return []
      const { source_component_id } = selected[0]
      if (db.simulation_spice_subcircuit.getWhere({ source_component_id }))
        return []
      const ports = db.source_port.list({ source_component_id })
      if (ports.length !== 2) return []
      return [[ports[0].source_port_id, ports[1].source_port_id]]
    },
  )
}
