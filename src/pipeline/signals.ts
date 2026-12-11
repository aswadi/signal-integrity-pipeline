import { cju } from "@tscircuit/circuit-json-util"
import type {
  CircuitJson,
  DriverPattern,
  SimulationPcbDriverReceiverChannel,
  SimulationPcbTransientChannelSimulation,
  SimulationPcbTransientChannelSimulationId,
  SourcePortId,
} from "../board"
import { isQuiet } from "../board"
import { edgeDurationSeconds, type IbisSources } from "../buffers"
import { planAggressors } from "./aggressors"
import { channelSimulationDurationSeconds } from "./channel-simulation-duration-seconds"
import { prepareTraceContacts } from "./channel-traces"
import type { NumericalSettings } from "./modeling"
import type { PreparedChannelSimulation } from "./prepared-channel-simulation"
import { scopeSignalPins } from "./scope-signal-pins"
import {
  type ChannelSimulationControlOptions,
  withChannelSimulationControls,
} from "./signal-controls"
import { channelSimulationCircuit } from "./signal-models"
import { compareNames } from "./signal-names"
import { inspectSignalPins } from "./signal-pins"
import { prepareSignalSettings } from "./signal-settings"
import { signalStepSeconds } from "./signal-step-seconds"
import { validateComponentModels } from "./validate-component-models"
import { validateSignalPins } from "./validate-signal-pins"
import { withUsedIbisModels } from "./with-used-ibis-models"

export { listChannelSimulations } from "./channel-simulation-declarations"

export { probeEndpoints } from "./probe-endpoints"
export { signalBits } from "./signal-bits"

/** One channel simulation's validated records. */
interface ChannelSelection {
  channelSimulation: SimulationPcbTransientChannelSimulation
  simulationPcbTransientChannelSimulationId: SimulationPcbTransientChannelSimulationId
  driverReceiverChannels: SimulationPcbDriverReceiverChannel[]
  circuit: CircuitJson
}

/** Require at least one channel with distinct names and record IDs. */
function validateChannelNames({
  channelSimulation,
  driverReceiverChannels,
  simulationPcbTransientChannelSimulationId,
}: Pick<
  ChannelSelection,
  | "channelSimulation"
  | "driverReceiverChannels"
  | "simulationPcbTransientChannelSimulationId"
>): void {
  const signalNames = new Set(
    driverReceiverChannels.map((signal) => signal.name),
  )
  const simulationPcbDriverReceiverChannelIds = new Set(
    driverReceiverChannels.map(
      (signal) => signal.simulation_pcb_driver_receiver_channel_id,
    ),
  )
  if (
    !driverReceiverChannels.length ||
    signalNames.size !== driverReceiverChannels.length ||
    simulationPcbDriverReceiverChannelIds.size !== driverReceiverChannels.length
  ) {
    throw new Error(
      `${channelSimulation.name || simulationPcbTransientChannelSimulationId}: require distinct named signals`,
    )
  }
}

/** Select the simulation's channels in stable name order. */
function selectChannelSimulation({
  boardCircuitJson,
  channelSimulation,
  simulationPcbTransientChannelSimulationId,
}: Pick<
  ChannelSimulationOptions,
  | "boardCircuitJson"
  | "channelSimulation"
  | "simulationPcbTransientChannelSimulationId"
>): ChannelSelection {
  const db = cju([...boardCircuitJson])
  const driverReceiverChannels = db.simulation_pcb_driver_receiver_channel.list(
    {
      simulation_pcb_transient_channel_simulation_id:
        simulationPcbTransientChannelSimulationId,
    },
  )
  driverReceiverChannels.sort((a, b) => compareNames({ a: a.name, b: b.name }))
  validateChannelNames({
    channelSimulation,
    driverReceiverChannels,
    simulationPcbTransientChannelSimulationId,
  })
  const circuit = channelSimulationCircuit({
    db,
    channelSimulation,
    driverReceiverChannels,
  })
  return {
    circuit,
    channelSimulation,
    simulationPcbTransientChannelSimulationId,
    driverReceiverChannels,
  }
}

/** A board and one validated simulation declaration with its model sources and radius. */
interface ChannelSimulationOptions {
  boardCircuitJson: CircuitJson
  channelSimulation: SimulationPcbTransientChannelSimulation
  simulationPcbTransientChannelSimulationId: SimulationPcbTransientChannelSimulationId
  sources: IbisSources
  nearbyGapMm: number
  captureDrivers?: boolean
  disabledAggressorPorts?: readonly SourcePortId[]
}

/** Lower controls and assemble the prepared simulation. */
function withPreparedChannelControls({
  settings,
  warnings,
  fastestEdgeSeconds,
  ...options
}: ChannelSimulationControlOptions & {
  settings: NumericalSettings
  warnings: string[]
  fastestEdgeSeconds: number
}): PreparedChannelSimulation {
  const { circuit, controls } = withChannelSimulationControls(options)
  const {
    channelSimulation,
    driverReceiverChannels,
    durationSeconds,
    pins,
    simulationPcbTransientChannelSimulationId,
  } = options
  const prepared: PreparedChannelSimulation = {
    channelSimulation,
    driverReceiverChannels,
    circuit,
    controls: { [simulationPcbTransientChannelSimulationId]: controls },
    pins,
    settings,
    durationSeconds,
    fastestEdgeSeconds,
  }
  if (warnings.length) prepared.warnings = warnings
  return prepared
}

/** Prepare one channel simulation from its declarations through controls and probes. */
export function prepareChannelSimulation(
  options: ChannelSimulationOptions,
): PreparedChannelSimulation {
  const { sources, channelSimulation, captureDrivers, disabledAggressorPorts } =
    options
  const nearbyGapMm =
    channelSimulation.nearby_copper_inclusion_distance ?? options.nearbyGapMm
  const { circuit, ...selection } = selectChannelSimulation(options)
  const inspection = { ...selection, circuit, sources, nearbyGapMm }
  const signalPins = inspectSignalPins(inspection)
  const scopedPins = scopeSignalPins({ ...inspection, signalPins })
  const scoped = { ...selection, ...scopedPins, circuit, signalPins }
  validateSignalPins(scoped)
  const aggressors = planAggressors({
    ...scoped,
    driven: signalPins.driven,
    disabledPorts: disabledAggressorPorts,
  })
  const patterns: DriverPattern[] = [...selection.driverReceiverChannels]
  const edgeTimesSeconds = [...signalPins.edgeTimesSeconds]
  for (const [port, signal] of aggressors) {
    if (signal === null || isQuiet(signal)) continue
    patterns.push(signal)
    edgeTimesSeconds.push(edgeDurationSeconds(scoped.pins.get(port)!))
  }
  const durationSeconds = channelSimulationDurationSeconds({
    channelSimulation: selection.channelSimulation,
    patterns,
  })
  const fastestEdgeSeconds = Math.min(...edgeTimesSeconds)
  const stepSeconds = signalStepSeconds({
    patterns,
    durationSeconds,
    fastestEdgeSeconds,
  })
  validateComponentModels({ ...scoped, topology: signalPins.topology })
  const traceContacts = prepareTraceContacts(scoped)
  const pruned = withUsedIbisModels(scoped)
  const supplied = prepareSignalSettings({
    pruned,
    signalPins,
    scopedPins,
    traceContacts,
  })
  return withPreparedChannelControls({
    ...selection,
    stepSeconds,
    fastestEdgeSeconds,
    ...supplied,
    durationSeconds,
    aggressors,
    captureDrivers,
    pins: pruned.pins,
    driven: signalPins.driven,
  })
}
