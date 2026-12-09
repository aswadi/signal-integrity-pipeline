import log from "@stdlib/math/base/special/ln/lib/index.js"
import type { LayerRef } from "circuit-json"
import { type CopperPoint, findViaAntipads } from "../board"
import type { Snapshot } from "../kernel"
import type { Copper } from "../model"

/** Diameter of the largest circle around the barrel clear of a crossed plane. */
export interface PlaneAntipad {
  layer: LayerRef
  heightMm: number
  antipadMm: number
}

/** Read apertures along the physical barrel, excluding the trace connection layers. */
export function viaPlaneAntipads({
  geometry,
  point,
  connectedLayers,
  lowMm,
  highMm,
  diameterMm,
}: {
  geometry: Snapshot<Copper>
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

/** Equivalent coax diameter whose capacitance equals the sum over neighboring plane regions. */
export function spanAntipad({
  planes,
  lowMm,
  highMm,
  diameterMm,
  assumedMm,
}: {
  planes: readonly PlaneAntipad[]
  lowMm: number
  highMm: number
  diameterMm: number
  assumedMm: number
}): number {
  const crossed = planes.filter(
    ({ heightMm }) => heightMm >= lowMm && heightMm <= highMm,
  )
  if (!crossed.length) return assumedMm
  if (crossed.length === 1) return crossed[0].antipadMm

  // Assign each slice of the barrel to the nearest plane with a measured clearance.
  // Coax capacitances add, so weight inverse log diameter ratios by slice length.
  let startMm = lowMm
  let lengthOverLogMm = 0
  for (const [index, plane] of crossed.entries()) {
    const next = crossed[index + 1]
    let endMm = highMm
    if (next) endMm = (plane.heightMm + next.heightMm) / 2
    lengthOverLogMm += (endMm - startMm) / log(plane.antipadMm / diameterMm)
    startMm = endMm
  }
  return diameterMm * Math.exp((highMm - lowMm) / lengthOverLogMm)
}
