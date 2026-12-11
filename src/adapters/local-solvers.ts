/** Availability and version information for one local executable. */
export interface LocalSolver {
  available: boolean
  version?: string
}

/** Local capabilities reported by the solver backend. */
export type LocalSolvers = Record<"ngspice", LocalSolver>
