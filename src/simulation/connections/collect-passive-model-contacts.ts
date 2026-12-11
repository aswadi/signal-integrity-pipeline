import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import { hasBuiltInPassiveModel, type SourcePortId } from "../../board"
import type { Modeling } from "../../model"
import { passiveSelectionComponents } from "../netlist/passive-selection-components"
import { placedSubcircuitPins } from "../netlist/placed-subcircuit-pins"

/** Ports of the selected passive models. */
type PassiveModelSourcePortIds = ReadonlySet<SourcePortId>

/** Find the physical ports of the passive models actually selected for the deck. */
export function collectPassiveModelContacts({
  db,
  modeling,
}: {
  db: CircuitJsonUtilObjects
  modeling: Modeling
}): PassiveModelSourcePortIds {
  const components = db.source_component.list()
  const contacts = new Set<SourcePortId>()
  for (const selection of modeling.passiveComponents ?? []) {
    const matchingComponents = passiveSelectionComponents({
      components,
      selection,
    })
    if (matchingComponents.length !== 1) continue
    const [component] = matchingComponents
    const sourceComponentId = component.source_component_id
    const placed = db.simulation_spice_subcircuit.list({
      source_component_id: sourceComponentId,
    })
    if (placed.length === 1) {
      const [model] = placed
      const pins = placedSubcircuitPins(model.subcircuit_source)
      if (!pins) continue
      const terminals = pins.map(
        (pin) => model.spice_pin_to_source_port_map[pin],
      )
      if (terminals.some((sourcePortId) => !sourcePortId)) continue
      for (const sourcePortId of terminals) contacts.add(sourcePortId)
    } else if (!placed.length && hasBuiltInPassiveModel(component)) {
      const ports = db.source_port.list({
        source_component_id: sourceComponentId,
      })
      if (ports.length !== 2) continue
      for (const { source_port_id } of ports) contacts.add(source_port_id)
    }
  }
  return contacts
}
