import type {
  PcbCopperPour,
  PcbTrace,
  PcbVia,
  SourceNet,
  SourcePort,
} from "circuit-json"

/** Copper and electrical nets kept by the channel proximity screen. */
export interface Scope {
  /** Largest XY gap between copper bounds that counts as nearby. */
  readonly nearbyGapMm: number
  /** Envelope of the channel copper used as the seed of the nearby search. */
  readonly channelCopperBounds?: {
    readonly xmin: number
    readonly ymin: number
    readonly xmax: number
    readonly ymax: number
  }
  /** The channel's own traces. */
  readonly channelPcbTraceIds: readonly PcbTrace["pcb_trace_id"][]
  /** Traces from the channel, nearby signal nets and nearby rails. */
  readonly extractedPcbTraceIds: readonly PcbTrace["pcb_trace_id"][]
  /** Vias for field extraction, including reference vias across the board. */
  readonly extractedPcbViaIds: readonly PcbVia["pcb_via_id"][]
  /** Pours on the declared reference and supply nets. */
  readonly referencePcbCopperPourIds: readonly PcbCopperPour["pcb_copper_pour_id"][]
  /** Supply or ground traces near the channel, kept as local copper only. */
  readonly nearbyRailPcbTraceIds: readonly PcbTrace["pcb_trace_id"][]
  /** Source ports and nets included with their full electrical nets. */
  readonly extractedSourceIds: readonly (
    | SourceNet["source_net_id"]
    | SourcePort["source_port_id"]
  )[]
}
