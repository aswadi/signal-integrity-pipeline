/**
 * solver — the one port to native execution, and the protocol for using it.
 * Owns: SolverRequest/SolverResult/RunSolver (public), result validation
 * (shape, exit code, required outputs), and capture of request/stdout/stderr/files as artifacts.
 * Does NOT own: interpreting solver output (simulation does that).
 * Imports: kernel.
 */

export { type AcceptedRun, invoke } from "./invoke"
export type {
  RunSolver,
  Solver,
  SolverContext,
  SolverRequest,
  SolverResult,
} from "./protocol"
export {
  DEFAULT_MAX_CONCURRENT_RUNS,
  validateMaxConcurrentRuns,
} from "./validate-max-concurrent-runs"
