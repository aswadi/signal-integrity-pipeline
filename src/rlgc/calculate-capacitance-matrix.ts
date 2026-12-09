import type { Matrix } from "../kernel"
import type { CrossSection } from "../model"
import { assertMatrixPassive } from "./assert-matrix-passive"
import { createZeroMatrix } from "./create-zero-matrix"
import { calculateRegionField } from "./cross-section-field"
import {
  DEFAULT_INTERFACE_EXTENT,
  DEFAULT_PANELS_PER_EDGE,
  MIN_INTERFACE_EXTENT,
  MIN_PANELS_PER_EDGE,
} from "./cross-section-mesh-options"
import { partitionCrossSection } from "./cross-section-regions"
import type { CrossSectionOptions } from "./cross-section-types"
import { validateCrossSection } from "./cross-section-validation"
import { fail } from "./diagnostics"
import { hasValidMeshOptions } from "./has-valid-mesh-options"

/** Calculate electrostatic capacitance without inductance or loss coefficients. */
export function calculateCapacitanceMatrix({
  crossSection,
  options = {},
}: {
  crossSection: CrossSection
  options?: Pick<CrossSectionOptions, "panelsPerEdge" | "interfaceExtent">
}): Matrix {
  validateCrossSection(crossSection)
  const {
    panelsPerEdge = DEFAULT_PANELS_PER_EDGE,
    interfaceExtent = DEFAULT_INTERFACE_EXTENT,
  } = options
  if (!hasValidMeshOptions({ panelsPerEdge, interfaceExtent }))
    fail({
      code: "cross_section_options",
      text: `Use >=${MIN_PANELS_PER_EDGE} panels per edge and interface extent >=${MIN_INTERFACE_EXTENT}`,
    })
  const capacitanceFaradsPerMeter = createZeroMatrix(
    crossSection.conductors.length,
  )
  for (const { region, conductorIndices } of partitionCrossSection(
    crossSection,
  )) {
    const field = calculateRegionField({
      region,
      panelsPerEdge,
      interfaceExtent,
      includeDielectricLoss: false,
    })
    for (const [i, globalRow] of conductorIndices.entries()) {
      for (const [j, globalColumn] of conductorIndices.entries())
        capacitanceFaradsPerMeter[globalRow][globalColumn] =
          field.capacitanceFaradsPerMeter[i][j]
    }
  }
  assertMatrixPassive({ matrix: capacitanceFaradsPerMeter, isStrict: true })
  return capacitanceFaradsPerMeter
}
