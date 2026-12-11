import type { ReferencePour, ReferenceSurface } from "../copper-geometry-types"

/** An eligible reference and its position relative to the signal copper. */
export interface PourSurface {
  pour: ReferencePour
  reference: ReferenceSurface
  isAboveSignal: boolean
  verticalGapMm: number
}
