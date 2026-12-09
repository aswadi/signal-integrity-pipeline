import type { LayerRef } from "circuit-json"
import { type CopperPoint, findViaAntipads } from "../board"
import type { Copper } from "../model"
import type { PlaneAntipad } from "./transitions/plane-antipad"

/** Read apertures along the physical barrel, excluding the trace connection layers. */
export function viaPlaneAntipads({
  geometry,
  point,
  connectedLayers,
  lowMm,
  highMm,
  diameterMm,
}: {
  geometry: Copper
  point: CopperPoint
  connectedLayers: readonly LayerRef[]
  lowMm: number
  highMm: number
  diameterMm: number
}): PlaneAntipad[] {
  const measured = findViaAntipads({ point, pours: geometry.pours })
  const planes: PlaneAntipad[] = []
  for (const layer of geometry.stackup.copperLayers) {
    const antipadMm = measured.get(layer.name)
    if (
      antipadMm === undefined ||
      antipadMm <= diameterMm ||
      connectedLayers.includes(layer.name)
    )
      continue
    const heightMm = (layer.zMinMm + layer.zMaxMm) / 2
    if (heightMm >= lowMm && heightMm <= highMm)
      planes.push({ layer: layer.name, heightMm, antipadMm })
  }
  return planes
}
