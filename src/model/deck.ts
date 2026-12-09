import type { SimulationPcbTransientChannelSimulation } from "circuit-json"
import type { Probe } from "./probe"

/** Executable SPICE input and evidence for a routed transient. */
export interface Deck {
  readonly simulationPcbTransientChannelSimulationId: SimulationPcbTransientChannelSimulation["simulation_pcb_transient_channel_simulation_id"]
  readonly name: string
  readonly deck: string
  readonly requestSha256: string
  readonly probes: readonly Probe[]
  readonly durationSeconds: number
  readonly stepSeconds: number
  readonly evidence: Readonly<Record<string, unknown>>
}
