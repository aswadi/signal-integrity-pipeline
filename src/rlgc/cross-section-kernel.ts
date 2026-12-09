/// <reference path="./stdlib-math.d.ts" />
import atan from "@stdlib/math/base/special/atan/lib/index.js"
import log from "@stdlib/math/base/special/ln/lib/index.js"
import log1p from "@stdlib/math/base/special/log1p/lib/index.js"
import sin from "@stdlib/math/base/special/sin/lib/index.js"
import sinh from "@stdlib/math/base/special/sinh/lib/index.js"
import { hypotenuse } from "../kernel"
import { evaluateLogDistanceIntegral } from "./cross-section-integrals"
import type { BoundaryPanel } from "./cross-section-types"
import { evaluateParallelPanelIntegral } from "./evaluate-parallel-panel-integral"

/** Four-point Gauss–Legendre nodes and weights on the interval [-1, 1]. */
const quadrature = [
  [-0.8611363115940526, 0.3478548451374538],
  [-0.3399810435848563, 0.6521451548625461],
  [0.3399810435848563, 0.6521451548625461],
  [0.8611363115940526, 0.3478548451374538],
]

/** Cross-product tolerance for deciding whether the panel directions are parallel. */
const PARALLEL_TOLERANCE = 1e-14

/** Length ratio and separation limits for the analytic parallel-panel integral. */
const MAX_PARALLEL_LENGTH_RATIO = 30
/** Separation in units of the longer panel length. */
const MAX_PARALLEL_SEPARATION = 3

/** The coplanar limit of the across-panel field is zero. */
const COPLANAR_TOLERANCE = 1e-15

/** Two-plane interactions at greater horizontal separation than this have negligible weight. */
const MAX_SEPARATION_IN_PLANE_HEIGHTS = 200

/** Keep the analytic singularity correction within this many combined panel lengths. */
const NEAR_PANEL_LENGTHS = 2

/** Integrated log singularity across a panel's own length. */
const SELF_LOG_INTEGRAL = 1.5

/** Target and source panels for the kernel interaction. */
interface PanelPair {
  targetPanel: BoundaryPanel
  sourcePanel: BoundaryPanel
}

/** Analytic source integral, with four-point target averaging, for the free-space logarithmic kernel. */
function evaluateFreeKernel({
  targetPanel,
  sourcePanel,
  isMirrored,
  isNormalField,
}: PanelPair & {
  isMirrored?: boolean
  isNormalField: boolean
}): number {
  let tangentZ = sourcePanel.tangentZ
  let sourceZMm = sourcePanel.centerZMm
  if (isMirrored) {
    tangentZ = -tangentZ
    sourceZMm = -sourceZMm
  }
  const dx = targetPanel.centerXMm - sourcePanel.centerXMm
  const dz = targetPanel.centerZMm - sourceZMm
  const isParallel =
    Math.abs(
      targetPanel.tangentX * tangentZ -
        targetPanel.tangentZ * sourcePanel.tangentX,
    ) < PARALLEL_TOLERANCE
  const longerPanelMm = Math.max(targetPanel.lengthMm, sourcePanel.lengthMm)
  const hasComparableLength =
    longerPanelMm <
    MAX_PARALLEL_LENGTH_RATIO *
      Math.min(targetPanel.lengthMm, sourcePanel.lengthMm)
  if (
    isParallel &&
    hasComparableLength &&
    hypotenuse(dx, dz) < MAX_PARALLEL_SEPARATION * longerPanelMm
  ) {
    // Project the center separation onto the source panel tangent and normal.
    const u = dx * sourcePanel.tangentX + dz * tangentZ
    const v = -dx * tangentZ + dz * sourcePanel.tangentX
    // The half-sum and half-difference of panel lengths locate the four endpoint pairs.
    const h = (targetPanel.lengthMm + sourcePanel.lengthMm) / 2
    const d = (targetPanel.lengthMm - sourcePanel.lengthMm) / 2
    const projection = {
      v,
      tangentX: sourcePanel.tangentX,
      tangentZ,
      isNormalField,
    }
    const high =
      evaluateParallelPanelIntegral({ x: u + h, ...projection }) -
      evaluateParallelPanelIntegral({ x: u + d, ...projection })
    const low = evaluateParallelPanelIntegral({ x: u - d, ...projection })
    const end = evaluateParallelPanelIntegral({ x: u - h, ...projection })
    return (
      (high - low + end) /
      (2 * Math.PI * targetPanel.lengthMm * sourcePanel.lengthMm)
    )
  }
  // For unequal potential panels, average over the shorter panel and integrate the longer panel.
  if (
    !isNormalField &&
    !isMirrored &&
    targetPanel.lengthMm > sourcePanel.lengthMm
  )
    return evaluateFreeKernel({
      targetPanel: sourcePanel,
      sourcePanel: targetPanel,
      isNormalField: false,
    })
  let result = 0
  for (const [t, weight] of quadrature) {
    const quadratureDxMm =
      targetPanel.centerXMm +
      (t * targetPanel.tangentX * targetPanel.lengthMm) / 2 -
      sourcePanel.centerXMm
    const quadratureDzMm =
      targetPanel.centerZMm +
      (t * targetPanel.tangentZ * targetPanel.lengthMm) / 2 -
      sourceZMm
    const u = quadratureDxMm * sourcePanel.tangentX + quadratureDzMm * tangentZ
    const v = -quadratureDxMm * tangentZ + quadratureDzMm * sourcePanel.tangentX
    const halfSourceLengthMm = sourcePanel.lengthMm / 2
    if (!isNormalField) {
      const potential =
        -(
          evaluateLogDistanceIntegral({ x: u + halfSourceLengthMm, y: v }) -
          evaluateLogDistanceIntegral({ x: u - halfSourceLengthMm, y: v })
        ) /
        (2 * Math.PI * sourcePanel.lengthMm)
      result += (potential * weight) / 2
      continue
    }
    const along =
      log(
        hypotenuse(u + halfSourceLengthMm, v) /
          hypotenuse(u - halfSourceLengthMm, v),
      ) / sourcePanel.lengthMm
    let across = 0
    const separation = Math.abs(v)
    if (!(separation < COPLANAR_TOLERANCE)) {
      const angle =
        atan((u + halfSourceLengthMm) / separation) -
        atan((u - halfSourceLengthMm) / separation)
      across = (Math.sign(v) * angle) / sourcePanel.lengthMm
    }
    const field =
      (tangentZ * along + sourcePanel.tangentX * across) / (2 * Math.PI)
    result += (field * weight) / 2
  }
  return result
}

/** Integrated free-space interaction before applying grounded-plane images. */
function evaluateDirectKernel({
  targetPanel,
  sourcePanel,
  isNormalField,
}: PanelPair & { isNormalField: boolean }): number {
  if (targetPanel !== sourcePanel)
    return evaluateFreeKernel({ targetPanel, sourcePanel, isNormalField })
  if (isNormalField) return 0
  return (-log(targetPanel.lengthMm) + SELF_LOG_INTEGRAL) / (2 * Math.PI)
}

/** Grounded half-space Green function with an analytic logarithmic singularity. */
function evaluateHalfSpaceKernel({
  targetPanel,
  sourcePanel,
}: PanelPair): number {
  const isNormalField = targetPanel.conductorIndex < 0
  return (
    evaluateDirectKernel({ targetPanel, sourcePanel, isNormalField }) -
    evaluateFreeKernel({
      targetPanel,
      sourcePanel,
      isMirrored: true,
      isNormalField,
    })
  )
}

/** Quadrature terms that depend on only one panel in a two-plane region. */
interface PanelQuadraturePoint {
  doubleOffsetXMm: number
  zMm: number
  sine: number
  weight: number
}

/** A panel and the samples shared by all its two-plane interactions. */
interface SampledPanel {
  panel: BoundaryPanel
  points: PanelQuadraturePoint[]
}

/** Panel interactions indexed in boundary matrix order. */
type PanelKernel = (targetIndex: number, sourceIndex: number) => number

/** Precompute panel samples once for the whole two-plane boundary matrix. */
export function createPanelKernel({
  panels,
  planeSpacingMm,
}: {
  panels: BoundaryPanel[]
  planeSpacingMm: number
}): PanelKernel {
  if (!planeSpacingMm)
    return (targetIndex, sourceIndex) =>
      evaluateHalfSpaceKernel({
        targetPanel: panels[targetIndex],
        sourcePanel: panels[sourceIndex],
      })

  const samples: SampledPanel[] = panels.map((panel) => ({
    panel,
    points: quadrature.map(([t, weight]) => {
      const zMm = panel.centerZMm + (t * panel.tangentZ * panel.lengthMm) / 2
      return {
        doubleOffsetXMm: t * panel.tangentX * panel.lengthMm,
        zMm,
        sine: sin((Math.PI * zMm) / planeSpacingMm),
        weight,
      }
    }),
  }))
  return (targetIndex, sourceIndex) =>
    evaluateTwoPlaneKernel({
      target: samples[targetIndex],
      source: samples[sourceIndex],
      planeSpacingMm,
    })
}

/** Integrate the exact two-plane Green function, analytically near its singularity. */
function evaluateTwoPlaneKernel({
  target,
  source,
  planeSpacingMm,
}: {
  target: SampledPanel
  source: SampledPanel
  planeSpacingMm: number
}): number {
  const targetPanel = target.panel
  const sourcePanel = source.panel
  const isNormalField = targetPanel.conductorIndex < 0
  const centerDx = targetPanel.centerXMm - sourcePanel.centerXMm
  const horizontalGap =
    Math.abs(centerDx) - (targetPanel.lengthMm + sourcePanel.lengthMm) / 2
  if (horizontalGap > MAX_SEPARATION_IN_PLANE_HEIGHTS * planeSpacingMm) return 0
  const isNear =
    hypotenuse(centerDx, targetPanel.centerZMm - sourcePanel.centerZMm) <
    NEAR_PANEL_LENGTHS * (targetPanel.lengthMm + sourcePanel.lengthMm)
  let result = 0
  if (isNear)
    result = evaluateDirectKernel({ targetPanel, sourcePanel, isNormalField })
  for (const targetPoint of target.points) {
    const { zMm: za, weight: wa } = targetPoint
    for (const sourcePoint of source.points) {
      const { zMm: zb, weight: wb } = sourcePoint
      const dx =
        centerDx +
        (targetPoint.doubleOffsetXMm - sourcePoint.doubleOffsetXMm) / 2
      const dz = za - zb
      // Scale the horizontal separation and direct and reflected vertical separations by pi / plane spacing.
      const u = (Math.PI * dx) / planeSpacingMm
      const v = (Math.PI * dz) / planeSpacingMm
      const s = (Math.PI * (za + zb)) / planeSpacingMm
      // Double quadrature points can be much farther apart than the nearest panel edges.
      const horizontalSeparation = Math.abs(dx) / planeSpacingMm
      if (horizontalSeparation > MAX_SEPARATION_IN_PLANE_HEIGHTS) {
        if (isNear && isNormalField)
          result -= (wa * wb * dz) / (8 * Math.PI * (dx * dx + dz * dz))
        if (isNear && !isNormalField)
          result += (wa * wb * log(hypotenuse(dx, dz))) / (8 * Math.PI)
        continue
      }
      const denominator = 2 * (sinh(u / 2) ** 2 + sin(v / 2) ** 2)
      const difference = 2 * targetPoint.sine * sourcePoint.sine
      const numerator = denominator + difference
      const isCoincident = dx === 0 && dz === 0
      if (isCoincident) {
        if (isNormalField)
          result -= (wa * wb * sin(s)) / (16 * planeSpacingMm * numerator)
        if (!isNormalField)
          result +=
            (wa * wb * log(numerator * 2 * (planeSpacingMm / Math.PI) ** 2)) /
            (16 * Math.PI)
        continue
      }
      if (isNormalField) {
        let field =
          (sin(v) / denominator - sin(s) / numerator) / (4 * planeSpacingMm)
        if (isNear) field -= dz / (2 * Math.PI * (dx * dx + dz * dz))
        result += (wa * wb * field) / 4
        continue
      }
      let potential = log1p(difference / denominator) / (4 * Math.PI)
      if (isNear) potential += log(hypotenuse(dx, dz)) / (2 * Math.PI)
      result += (wa * wb * potential) / 4
    }
  }
  return result
}
