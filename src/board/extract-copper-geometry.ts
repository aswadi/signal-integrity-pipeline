import type { Copper } from "../model"
import type { CopperGeometryExtractionOptions } from "./copper-geometry-extraction-options"
import { stepCopperGeometryExtraction } from "./copper-geometry-extraction-steps"

/** Extract copper geometry synchronously when incremental progress is unnecessary. */
export function extractCopperGeometry(
  options: CopperGeometryExtractionOptions,
): Copper {
  const steps = stepCopperGeometryExtraction(options)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}
