import { Box } from "@flatten-js/core"
import type { LayerRef, PcbVia } from "circuit-json"
import { type CopperBox, copperBox } from "./copper-box"

/** A board without blind vias is drilled through the full stack. */
export function viaBox({
  via,
  boardLayers,
  blindViasAllowed,
}: {
  via: PcbVia
  boardLayers: readonly LayerRef[]
  blindViasAllowed: boolean
}): CopperBox {
  const radius = via.outer_diameter / 2
  const { x, y } = via
  const xy = new Box(x - radius, y - radius, x + radius, y + radius)
  let occupiedLayers = boardLayers
  if (blindViasAllowed) occupiedLayers = via.layers
  return copperBox({ xy, occupiedLayers, boardLayers })
}
