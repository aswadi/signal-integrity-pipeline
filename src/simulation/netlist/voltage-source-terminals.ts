import type { SimulationVoltageSource } from "circuit-json"
import type { SourceNetId, SourcePortId } from "../../board"

/** A voltage source's serialized terminal ids, which may be absent on invalid input. */
type VoltageSourceTerminals = [
  positive: SourcePortId | SourceNetId | undefined,
  negative: SourcePortId | SourceNetId | undefined,
]

/** Reads terminals from the Circuit JSON DC or AC source record. */
export function voltageSourceTerminals(
  source: SimulationVoltageSource,
): VoltageSourceTerminals {
  if (source.is_dc_source) {
    return [
      source.positive_source_port_id ?? source.positive_source_net_id,
      source.negative_source_port_id ?? source.negative_source_net_id,
    ]
  }
  return [source.terminal1_source_port_id, source.terminal2_source_port_id]
}
