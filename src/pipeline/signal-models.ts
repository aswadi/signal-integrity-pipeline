import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import {
  type CircuitJson,
  endpointPorts,
  type SignalEndpoint,
  type SimulationIbisModel,
  type SimulationPcbDriverReceiverChannel,
  type SimulationPcbTransientChannelSimulation,
  type SourcePortId,
} from "../board"

/** Selected IBIS model for a single-ended pin or one ordered differential leg. */
function selectedIbisModel({
  endpoint,
  index,
}: {
  endpoint: SignalEndpoint
  index: number
}): string | undefined {
  if ("source_port_id" in endpoint) return endpoint.ibis_model_name
  if (index === 0) return endpoint.p_ibis_model_name
  return endpoint.n_ibis_model_name
}

/** Map each IBIS record that needs a copy with selected endpoint models. */
type IbisModelOverrides = Map<CircuitJson[number], SimulationIbisModel>

/** Collect model choices and prepare replacements for the matching IBIS records. */
function ibisModelOverrides({
  db,
  driverReceiverChannels,
}: {
  db: CircuitJsonUtilObjects
  driverReceiverChannels: SimulationPcbDriverReceiverChannel[]
}): IbisModelOverrides {
  const modelNameBySourcePortId = new Map<SourcePortId, string>()
  for (const signal of driverReceiverChannels) {
    for (const endpoint of [signal.driver, ...signal.receivers]) {
      for (const [index, sourcePortId] of endpointPorts(endpoint).entries()) {
        const modelName = selectedIbisModel({ endpoint, index })
        if (modelName === undefined) continue
        const previous = modelNameBySourcePortId.get(sourcePortId)
        if (previous !== undefined && previous !== modelName) {
          throw new Error(
            `Conflicting IBIS models for source port ${sourcePortId}: "${previous}" and "${modelName}".`,
          )
        }
        modelNameBySourcePortId.set(sourcePortId, modelName)
      }
    }
  }
  const models: IbisModelOverrides = new Map()
  for (const record of db.simulation_ibis_model.list()) {
    const overrides = Object.entries(
      record.ibis_pin_name_to_source_port_id,
    ).flatMap(([pin, sourcePortId]) => {
      const modelName = modelNameBySourcePortId.get(sourcePortId)
      if (modelName === undefined) return []
      return [[pin, modelName] as const]
    })
    if (!overrides.length) continue
    models.set(record, {
      ...record,
      ibis_pin_name_to_model_name: {
        ...record.ibis_pin_name_to_model_name,
        ...Object.fromEntries(overrides),
      },
    })
  }
  return models
}

/** Keep the board and part models, then apply the selected simulation's endpoint choices. */
export function channelSimulationCircuit({
  db,
  channelSimulation,
  driverReceiverChannels,
}: {
  db: CircuitJsonUtilObjects
  channelSimulation: SimulationPcbTransientChannelSimulation
  driverReceiverChannels: SimulationPcbDriverReceiverChannel[]
}): CircuitJson {
  const models = ibisModelOverrides({ db, driverReceiverChannels })
  const partModelRecords = new Set<CircuitJson[number]>([
    ...db.simulation_ibis_model.list(),
    ...db.simulation_voltage_source.list(),
    ...db.simulation_spice_subcircuit.list(),
  ])
  const circuit = db
    .toArray()
    .filter(
      (record) =>
        !record.type.startsWith("simulation_") || partModelRecords.has(record),
    )
    .map((record) => models.get(record) ?? record)
  circuit.push(channelSimulation, ...driverReceiverChannels)
  return circuit
}
