import type { WireSection } from "../copper-geometry-types"

/** An interval along a section's canonical longitudinal axis, in millimetres. */
export type LongitudinalInterval = Pick<WireSection, "startMm" | "endMm">
