import type { SourcePort } from "circuit-json"

/** Run controls lowered from channel declarations for the IBIS converter. */
export interface Control {
  states: readonly {
    source_port_id: SourcePort["source_port_id"]
    is_output: boolean
    is_output_enabled?: boolean
  }[]
  stimuli: readonly {
    name: string
    source_port_id: SourcePort["source_port_id"]
    bit_duration_ms: number
    start_time_ms: number
    initial_state: 0 | 1
    inverted?: boolean
    transmission_pattern: {
      transmission_type: "bits"
      bits: string
      repeat: boolean
    }
  }[]
}
