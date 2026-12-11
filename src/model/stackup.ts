import type { LayerRef, PcbBoard } from "circuit-json"

/** Physical copper and dielectric layers in solver coordinates. */
export interface Stackup {
  readonly pcbBoardId: PcbBoard["pcb_board_id"]
  readonly copperLayers: readonly {
    readonly name: LayerRef
    readonly zMinMm: number
    readonly zMaxMm: number
    readonly conductivitySm: number
  }[]
  readonly dielectrics: readonly {
    readonly material?: string
    readonly zMinMm: number
    readonly zMaxMm: number
    readonly relativePermittivity?: number
  }[]
  readonly relativePermittivity?: number
  readonly viaPlatingMm?: number
}
