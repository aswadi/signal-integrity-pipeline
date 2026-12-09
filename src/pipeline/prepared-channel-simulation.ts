import type {
  CircuitJson,
  SimulationPcbDriverReceiverChannel,
  SimulationPcbTransientChannelSimulation,
  SourcePortId,
} from "../board"
import type { InspectedPin } from "../buffers"
import type { Control } from "../model"
import type { NumericalSettings } from "./modeling"

/** The lowered circuit and controls for a single transient channel simulation. */
export interface PreparedChannelSimulation {
  warnings?: string[]
  durationSeconds: number
  fastestEdgeSeconds: number
  channelSimulation: SimulationPcbTransientChannelSimulation
  driverReceiverChannels: SimulationPcbDriverReceiverChannel[]
  circuit: CircuitJson
  controls: Record<string, Control>
  pins: Map<SourcePortId, InspectedPin>
  settings: NumericalSettings
}
