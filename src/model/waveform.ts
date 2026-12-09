import type { SourcePort } from "circuit-json"

/** Recorded voltages at one source port, aligned with the capture's timestamps. */
export interface Waveform {
  readonly name: string
  readonly sourcePortId: SourcePort["source_port_id"]
  readonly voltageLevels: readonly number[]
}
