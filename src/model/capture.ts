import type { Waveform } from "./waveform"

/** A completed transient and the voltages recorded at its probes. */
export interface Capture {
  readonly kind: "completed"
  readonly qualification: "candidate-unqualified"
  readonly timestampsSeconds: readonly number[]
  readonly probes: readonly Waveform[]
}
