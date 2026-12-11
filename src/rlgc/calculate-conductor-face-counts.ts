import { calculateHorizontalPanelCount } from "./calculate-horizontal-panel-count"
import type { RegionMeshInput } from "./cross-section-types"

/** Horizontal face counts in conductor order, reusable across vacuum wall displacements. */
export function calculateConductorFaceCounts({
  region,
  panelsPerEdge,
}: RegionMeshInput): number[] {
  return region.conductors.map((conductor) => {
    let clearanceMm = conductor.zMm
    if (region.planeSpacingMm) {
      clearanceMm = Math.min(
        clearanceMm,
        region.planeSpacingMm - conductor.zMm - conductor.thicknessMm,
      )
    }
    return calculateHorizontalPanelCount({
      panelsPerEdge,
      lengthMm: conductor.widthMm,
      clearanceMm,
    })
  })
}
