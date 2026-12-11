import type { CrossSectionDielectricLayer } from "./cross-section-types"

/** Relative permittivity and loss tangent of the material at a boundary. */
type BoundaryMaterial = Pick<
  CrossSectionDielectricLayer,
  "relativePermittivity" | "lossTangent"
>

/** Material adjacent to a boundary; non-overlapping dielectric layers leave air elsewhere. */
export function getMaterial({
  dielectricLayers,
  zMm,
}: {
  dielectricLayers: CrossSectionDielectricLayer[]
  zMm: number
}): BoundaryMaterial {
  return (
    dielectricLayers.find(
      (layer) => zMm > layer.zMm && zMm < layer.zMm + layer.thicknessMm,
    ) ?? { relativePermittivity: 1, lossTangent: 0 }
  )
}
