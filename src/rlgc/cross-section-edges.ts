import type { BoundaryEdge } from "./boundary-edge"
import type {
  CrossSectionConductor,
  CrossSectionDielectricLayer,
} from "./cross-section-types"
import { getMaterial } from "./get-material"
import { mergeCoordinates } from "./merge-coordinates"

/** Plan one conductor's faces, splitting the sides wherever dielectric material changes. */
export function planConductorEdges({
  verticalSteps,
  facePanelCount,
  conductor,
  conductorIndex,
  dielectricLayers,
  materialProbeMm,
  coordinateToleranceMm,
}: {
  verticalSteps: number
  facePanelCount: number
  conductor: CrossSectionConductor
  conductorIndex: number
  dielectricLayers: CrossSectionDielectricLayer[]
  materialProbeMm: number
  coordinateToleranceMm: number
}): BoundaryEdge[] {
  const bottomZMm = conductor.zMm
  const topZMm = bottomZMm + conductor.thicknessMm
  const leftXMm = conductor.xMm - conductor.widthMm / 2
  const rightXMm = conductor.xMm + conductor.widthMm / 2
  const bottomMaterial = getMaterial({
    dielectricLayers,
    zMm: bottomZMm - materialProbeMm,
  })
  const topMaterial = getMaterial({
    dielectricLayers,
    zMm: topZMm + materialProbeMm,
  })
  const edges: BoundaryEdge[] = [
    {
      startXMm: leftXMm,
      startZMm: bottomZMm,
      endXMm: rightXMm,
      endZMm: bottomZMm,
      conductorIndex,
      ...bottomMaterial,
      steps: facePanelCount,
    },
    {
      startXMm: rightXMm,
      startZMm: topZMm,
      endXMm: leftXMm,
      endZMm: topZMm,
      conductorIndex,
      ...topMaterial,
      steps: facePanelCount,
    },
  ]
  const boundaries = dielectricLayers.flatMap((layer) => [
    layer.zMm,
    layer.zMm + layer.thicknessMm,
  ])
  const interior = boundaries.filter(
    (zMm) =>
      zMm > bottomZMm + coordinateToleranceMm &&
      zMm < topZMm - coordinateToleranceMm,
  )
  const sidewallBoundaryHeightsMm = mergeCoordinates({
    coordinatesMm: [bottomZMm, topZMm, ...interior],
    coordinateToleranceMm,
  })
  for (let k = 1; k < sidewallBoundaryHeightsMm.length; k++) {
    const adjacent = getMaterial({
      dielectricLayers,
      zMm:
        (sidewallBoundaryHeightsMm[k - 1] + sidewallBoundaryHeightsMm[k]) / 2,
    })
    edges.push({
      startXMm: rightXMm,
      startZMm: sidewallBoundaryHeightsMm[k - 1],
      endXMm: rightXMm,
      endZMm: sidewallBoundaryHeightsMm[k],
      conductorIndex,
      ...adjacent,
      steps: verticalSteps,
    })
    edges.push({
      startXMm: leftXMm,
      startZMm: sidewallBoundaryHeightsMm[k],
      endXMm: leftXMm,
      endZMm: sidewallBoundaryHeightsMm[k - 1],
      conductorIndex,
      ...adjacent,
      steps: verticalSteps,
    })
  }
  return edges
}
