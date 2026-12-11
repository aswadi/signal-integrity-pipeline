import type { BaseSolver } from "@tscircuit/solver-utils"
import type { Artifact } from "../kernel"
import type { Experiment } from "../model"

/** A solver that enriches one experiment and emits its own files. */
export type ItemSolver = BaseSolver & {
  getOutput(): Experiment
  getArtifacts(): readonly Artifact[]
  abort?(): void
}

/** Construct item solvers with resources shared across a stage. */
export interface ItemFactory {
  create(experiment: Experiment): ItemSolver
  clear(): void
}
