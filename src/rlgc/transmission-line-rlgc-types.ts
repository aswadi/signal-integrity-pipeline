import type { Rlgc } from "../model"

/** Serialized relative conductor geometry, reference planes and dielectric layers. */
export type CrossSectionKey = string

/** Per-unit-length matrices for one unique cross-section. */
export type CrossSectionSolution = Rlgc["crossSectionSolutions"][number]

/** A solved group tied to the source wire section screened for coupling. */
export type SolvedWireSection = Rlgc["solvedWireSections"][number]
