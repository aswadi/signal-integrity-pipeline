import {
  getPlatedHolePolygon,
  getSmtPadPolygon,
} from "@tscircuit/circuit-json-util"
import type { LayerRef, PcbPlatedHole, PcbSmtPad } from "circuit-json"
import { type CopperBox, copperBox } from "./copper-box"

/** A surface-mount pad or plated hole with its copper outline. */
export type Pad = PcbSmtPad | PcbPlatedHole

/** Bound component pad copper using the same outlines as routed topology. */
export function padBox({
  pad,
  boardLayers,
}: {
  pad: Pad
  boardLayers: readonly LayerRef[]
}): CopperBox {
  if (pad.type === "pcb_smtpad")
    return copperBox({
      xy: getSmtPadPolygon(pad).box,
      occupiedLayers: [pad.layer],
      boardLayers,
    })
  const xy = getPlatedHolePolygon(pad).box
  return copperBox({ xy, occupiedLayers: pad.layers, boardLayers })
}
