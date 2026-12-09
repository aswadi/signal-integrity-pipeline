import type { SourcePortId, SourceTraceId } from "../board"
import type { Snapshot } from "../kernel"
import type { Copper, Dielectric, Rlgc, Scope } from "../model"

import type { ChannelNetlist } from "./channel-netlist"
import type { VoltageProbePlan } from "./types"

/** Settings for the route ladder mesh and convergence. */
export interface RouteCompileOptions {
  readonly fastestEdgeSeconds: number
  readonly refinement: number
  panels?: number
  currentToleranceA?: number
  cellsPerRise?: number
}

/** Scoped copper, extracted fields and channel netlist for a routed deck. */
export interface RouteNetworkInput {
  simulationPcbTransientChannelSimulationId: string
  name: string
  copper: Copper
  scope: Scope
  extracted: Rlgc
  channelNetlist: ChannelNetlist
  materials: Dielectric
  options: RouteCompileOptions
  warnings: readonly string[]
  artifactPrefix: string
}
/** Executable SPICE input and evidence for one routed transient. */
export type RoutedDeck = Snapshot<{
  simulationPcbTransientChannelSimulationId: string
  name: string
  deck: string
  requestSha256: string
  probes: VoltageProbePlan[]
  durationSeconds: number
  stepSeconds: number
  evidence: Record<string, unknown>
}>
/** A completed live transient; failures never expose a partial capture. */
export type RoutedCapture = Snapshot<{
  kind: "completed"
  qualification: "candidate-unqualified"
  timestampsSeconds: number[]
  probes: RoutedProbeCapture[]
}>

/** Recorded voltages for a physical source port at the capture's adaptive sample times. */
interface RoutedProbeCapture {
  name: string
  sourcePortId: SourcePortId
  voltageLevels: number[]
}
