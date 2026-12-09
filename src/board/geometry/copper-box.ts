import type { LayerRef } from "circuit-json"
import type { CopperBounds } from "./copper-bounds"

/** Bounds in board millimetres and the inclusive span of occupied layer indices. */
export interface CopperBox {
  xy: CopperBounds
  firstLayer: number
  lastLayer: number
}

/** Attach a planar bound to the span of copper layers occupied by the feature. */
export function copperBox({
  xy,
  occupiedLayers,
  boardLayers,
}: {
  xy: CopperBounds
  occupiedLayers: readonly LayerRef[]
  boardLayers: readonly LayerRef[]
}): CopperBox {
  const indices = occupiedLayers.map((layer) => boardLayers.indexOf(layer))
  return {
    xy,
    firstLayer: Math.min(...indices),
    lastLayer: Math.max(...indices),
  }
}
