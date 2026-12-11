import { type Matrix, symmetrize } from "../kernel"
import { calculateMatrixInverse } from "./cross-section-matrix"
import {
  VACUUM_PERMEABILITY_H_PER_M,
  VACUUM_PERMITTIVITY_F_PER_M,
} from "./cross-section-types"

/** High-frequency external inductance from the vacuum Maxwell capacitance. */
export function calculateExternalInductance(
  vacuumCapacitanceFaradsPerMeter: Matrix,
): Matrix {
  return symmetrize(
    calculateMatrixInverse(vacuumCapacitanceFaradsPerMeter).map((row) =>
      row.map(
        (coefficient) =>
          VACUUM_PERMEABILITY_H_PER_M *
          VACUUM_PERMITTIVITY_F_PER_M *
          coefficient,
      ),
    ),
  )
}
