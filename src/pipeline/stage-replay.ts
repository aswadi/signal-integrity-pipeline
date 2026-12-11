import type { Experiment } from "../model"
import type { SolverContext } from "../solver"

/** Data and the injected capability needed to replay a routed stage. */
export interface StageReplay {
  experiments: readonly Experiment[]
  context?: SolverContext
}
