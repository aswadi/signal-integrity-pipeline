import type { Dielectric, Stackup } from "../model"
import type { CrossSectionDielectricLayer } from "./cross-section"
import { fail } from "./diagnostics"

type LaminateLayer = Stackup["dielectrics"][number]

/** Use the adjacent laminate whose center is closer to the interior copper slot. */
function findNearestLaminate({
  lowerLaminate,
  upperLaminate,
  centerMm,
}: {
  lowerLaminate: LaminateLayer
  upperLaminate: LaminateLayer
  centerMm: number
}): LaminateLayer {
  const lowerCenterMm = (lowerLaminate.zMinMm + lowerLaminate.zMaxMm) / 2
  const upperCenterMm = (upperLaminate.zMinMm + upperLaminate.zMaxMm) / 2
  if (centerMm - lowerCenterMm <= upperCenterMm - centerMm) return lowerLaminate
  return upperLaminate
}

/** Convert one stackup interval to the planar laminate model. */
function buildLaminateLayer({
  laminate,
  zMinMm,
  zMaxMm,
  lossTangent,
}: {
  laminate: LaminateLayer
  zMinMm: number
  zMaxMm: number
  lossTangent: number
}): CrossSectionDielectricLayer {
  const { relativePermittivity } = laminate
  if (relativePermittivity === undefined)
    fail({
      code: "cross_section_geometry",
      text: `Laminate at z=${laminate.zMinMm} mm needs declared relative permittivity`,
    })
  return {
    zMm: zMinMm,
    thicknessMm: zMaxMm - zMinMm,
    relativePermittivity,
    lossTangent,
  }
}

/** Fill interior copper slots with adjacent laminate and model both outer faces with soldermask. */
export function buildDielectricLayers({
  stackup,
  materials,
}: {
  stackup: Stackup
  materials: Dielectric
}): CrossSectionDielectricLayer[] {
  const { dielectrics, copperLayers } = stackup
  const dielectricLayers: CrossSectionDielectricLayer[] = []
  for (const [layerIndex, laminate] of dielectrics.entries()) {
    const lowerLaminate = dielectrics[layerIndex - 1]
    const lossTangent = materials.laminateLossTangent
    if (lowerLaminate && lowerLaminate.zMaxMm < laminate.zMinMm) {
      const zMinMm = lowerLaminate.zMaxMm
      const zMaxMm = laminate.zMinMm
      dielectricLayers.push(
        buildLaminateLayer({
          laminate: findNearestLaminate({
            lowerLaminate,
            upperLaminate: laminate,
            centerMm: (zMinMm + zMaxMm) / 2,
          }),
          zMinMm,
          zMaxMm,
          lossTangent,
        }),
      )
    }
    dielectricLayers.push(
      buildLaminateLayer({
        laminate,
        zMinMm: laminate.zMinMm,
        zMaxMm: laminate.zMaxMm,
        lossTangent,
      }),
    )
  }

  const { maskThicknessMm, maskRelativePermittivity, maskLossTangent } =
    materials
  if (maskThicknessMm === 0) return dielectricLayers
  for (const copperLayer of copperLayers) {
    if (copperLayer.name !== "top" && copperLayer.name !== "bottom") continue
    let zMm = copperLayer.zMinMm
    if (copperLayer.name === "bottom") zMm -= maskThicknessMm
    dielectricLayers.push({
      zMm,
      thicknessMm: copperLayer.zMaxMm - copperLayer.zMinMm + maskThicknessMm,
      relativePermittivity: maskRelativePermittivity,
      lossTangent: maskLossTangent,
    })
  }
  return dielectricLayers.sort(
    (firstLayer, secondLayer) => firstLayer.zMm - secondLayer.zMm,
  )
}
