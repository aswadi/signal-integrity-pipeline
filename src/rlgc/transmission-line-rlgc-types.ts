import type { WireSection } from "../board"
import type { Snapshot } from "../kernel"
import type { Dielectric } from "../model"
import type { RlgcMatrices } from "./cross-section"
import type { MaskThicknessSource } from "./dielectric-materials"
import type { PairCoupling } from "./wire-coupling"

/** Serialized relative conductor geometry, reference planes, and dielectric layers. */
export type CrossSectionKey = string

/** Per-unit-length matrices for one unique cross-section. */
export interface CrossSectionSolution {
  crossSectionKey: CrossSectionKey
  rlgcMatrices: Snapshot<RlgcMatrices>
}

/** A solved group tied to the source wire section screened for coupling. */
export interface SolvedWireSection
  extends Snapshot<WireSection>,
    CrossSectionSolution {
  wireSectionIndex: number
}

/** Solved wire sections and the material and coupling decisions used to construct them. */
export type TransmissionLineRlgc = Snapshot<{
  solvedWireSections: SolvedWireSection[]
  crossSectionSolutions: CrossSectionSolution[]
  pairCouplings: PairCoupling[]
  materials: Dielectric
  maskThicknessSource: MaskThicknessSource
  panelsPerEdge: number
  warnings: string[]
}>
