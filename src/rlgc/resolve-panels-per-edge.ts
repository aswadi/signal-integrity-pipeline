import {
  DEFAULT_PANELS_PER_EDGE,
  MIN_PANELS_PER_EDGE,
} from "./cross-section-mesh-options"
import { fail } from "./diagnostics"
import { isPanelCountValid } from "./is-panel-count-valid"

/** Resolve the default conductor edge resolution before starting a stepped solve. */
export function resolvePanelsPerEdge(
  panelsPerEdge: number = DEFAULT_PANELS_PER_EDGE,
): number {
  if (!isPanelCountValid(panelsPerEdge))
    fail({
      code: "cross_section_options",
      text: `Use an integer >=${MIN_PANELS_PER_EDGE} panels per edge`,
    })
  return panelsPerEdge
}
