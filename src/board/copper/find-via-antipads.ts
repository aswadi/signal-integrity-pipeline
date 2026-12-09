import { polygonContains } from "../geometry/polygon"
import { polygonCutoutContains } from "../geometry/polygon-cutout-contains"
import type { CopperPoint } from "../geometry/types"
import type { LayerRef } from "../schema"
import { measurePourBoundsGapMm } from "./measure-pour-bounds-gap-mm"
import { measurePourGapMm } from "./measure-pour-gap-mm"
import type { ReferenceGeometry } from "./reference-geometry"

/** Twice the distance to copper on each layer with an enclosed opening at the via. */
export function findViaAntipads({
  point,
  pours,
}: {
  point: CopperPoint
  pours: ReferenceGeometry["pours"]
}): ReadonlyMap<LayerRef, number> {
  const aperturedLayers = new Set(
    pours
      .filter(({ polygon }) => polygonCutoutContains({ point, polygon }))
      .map(({ layer }) => layer),
  )
  const diameters = new Map<LayerRef, number>()
  for (const layer of aperturedLayers) {
    const layerPours = pours.filter((pour) => pour.layer === layer)
    if (layerPours.some(({ polygon }) => polygonContains({ point, polygon })))
      continue
    let radiusMm = Infinity
    for (const pour of layerPours) {
      if (measurePourBoundsGapMm({ point, pour }) >= radiusMm) continue
      radiusMm = Math.min(radiusMm, measurePourGapMm({ point, pour }))
    }
    diameters.set(layer, 2 * radiusMm)
  }
  return diameters
}
