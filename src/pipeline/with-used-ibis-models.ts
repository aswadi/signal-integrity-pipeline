import { cju } from "@tscircuit/circuit-json-util"
import type { CircuitJson, SourcePortId } from "../board"
import type { InspectedPin } from "../buffers"
import { snapshot } from "../kernel"

/** Pruned circuit and inspected pins pointing to its updated model records. */
export interface PrunedIbisModels {
  circuit: CircuitJson
  pins: Map<SourcePortId, InspectedPin>
}

/** Copy one IBIS model with only its retained port and reference mappings. */
function prunedIbisModel({
  model,
  usedPins,
}: {
  model: InspectedPin["model"]
  usedPins: InspectedPin[]
}): InspectedPin["model"] {
  const ports = new Set(
    usedPins.flatMap((pin) => [pin.port, ...Object.values(pin.references)]),
  )
  const mappings = Object.entries(model.ibis_pin_name_to_source_port_id)
  return {
    ...model,
    ibis_pin_name_to_source_port_id: Object.fromEntries(
      mappings.filter(([, port]) => ports.has(port)),
    ),
    ibis_pin_name_to_reference_source_port_ids: Object.fromEntries(
      usedPins.map(({ pin, references }) => [
        pin,
        {
          pullup_reference_source_port_id: references.pullup,
          pulldown_reference_source_port_id: references.pulldown,
          power_clamp_reference_source_port_id: references.powerClamp,
          ground_clamp_reference_source_port_id: references.groundClamp,
          external_reference_source_port_id: references.external,
        },
      ]),
    ),
  }
}

/** Keep only IBIS models and mapped ports needed by the retained pins. */
export function withUsedIbisModels({
  circuit,
  pins,
}: {
  circuit: CircuitJson
  pins: Map<SourcePortId, InspectedPin>
}): PrunedIbisModels {
  const db = cju([...circuit])
  const models = new Map<
    CircuitJson[number],
    InspectedPin["model"] | undefined
  >()
  for (const model of db.simulation_ibis_model.list()) {
    const used = [...pins.values()].filter((pin) => pin.model === model)
    if (used.length === 0) models.set(model, undefined)
    else models.set(model, snapshot(prunedIbisModel({ model, usedPins: used })))
  }
  return {
    circuit: circuit.flatMap((record): CircuitJson => {
      if (!models.has(record)) return [record]
      const model = models.get(record)
      if (model === undefined) return []
      return [model]
    }),
    pins: new Map(
      Array.from(pins, ([sourcePortId, pin]) => {
        const model = models.get(pin.model)
        if (!model)
          throw new Error(`${sourcePortId}: missing scoped IBIS model`)
        return [sourcePortId, { ...pin, model }]
      }),
    ),
  }
}
