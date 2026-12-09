import type { SourcePortId, SourceTraceId } from "../board"
import type { Snapshot } from "../kernel"
import type { Copper, Dielectric, Netlist, Probe, Rlgc, Scope } from "../model"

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
