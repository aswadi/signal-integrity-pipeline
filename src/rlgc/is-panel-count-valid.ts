import { MIN_PANELS_PER_EDGE } from "./cross-section-mesh-options"

/** Check the panel count supported by the field discretization. */
export function isPanelCountValid(panelsPerEdge: number): boolean {
  return Number.isInteger(panelsPerEdge) && panelsPerEdge >= MIN_PANELS_PER_EDGE
}
