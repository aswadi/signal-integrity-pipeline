import type { Snapshot } from "../kernel"
import type { Scope } from "../model"

import type { SourcePortId } from "./ids"
import type { CircuitJson } from "./schema"

/** The board, copper scope and required ports for copper geometry extraction. */
export interface CopperGeometryExtractionInput {
  readonly circuitJson: Snapshot<CircuitJson>
  readonly copperScope: Snapshot<Scope>
  readonly requiredSourcePortIds: readonly SourcePortId[]
  readonly artifactPrefix: string
}
