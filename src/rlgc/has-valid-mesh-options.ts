import { MIN_INTERFACE_EXTENT } from "./cross-section-mesh-options"
import { isPanelCountValid } from "./is-panel-count-valid"

/** Check panel resolution and interface padding shared by the capacitance and full RLGC calculation. */
export function hasValidMeshOptions({
  panelsPerEdge,
  interfaceExtent,
}: {
  panelsPerEdge: number
  interfaceExtent: number
}): boolean {
  return (
    isPanelCountValid(panelsPerEdge) &&
    Number.isFinite(interfaceExtent) &&
    interfaceExtent >= MIN_INTERFACE_EXTENT
  )
}
