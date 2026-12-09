import type { Solver } from "../solver"

export interface NativeSolverOptions {
  tools?: Partial<Record<Solver, string>>
  /** Give this adapter a separate queue with the specified number of slots. */
  maxConcurrentRuns?: number
}
