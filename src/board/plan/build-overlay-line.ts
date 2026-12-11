import type { Line, Point } from "graphics-debug"
import { type PlanOverlay, planColors } from "../plan-visual-types"
import { buildBypassPoints } from "./build-bypass-points"
import { getDirection } from "./get-direction"
import { offsetPoint } from "./offset-point"

/** Dashed joins, amber series bridges and red failure overlays. */
export function buildOverlayLine({
  overlay,
  from,
  to,
  unitMm,
}: {
  overlay: PlanOverlay
  from: Point
  to: Point
  unitMm: number
}): Line {
  const { kind, label } = overlay
  if (kind === "series") {
    const axis = getDirection({ from, to })
    const points = [0, 0.24, 0.37, 0.5, 0.63, 0.76, 1].map((fraction, i) =>
      offsetPoint({
        point: from,
        axis,
        along: fraction * axis.lengthMm,
        across: [0, 0, 0.52, -0.52, 0.52, 0, 0][i] * unitMm,
      }),
    )
    return {
      points,
      label,
      layer: "topology",
      strokeColor: planColors.series,
      strokeWidth: unitMm * 0.55,
      zIndex: 3,
    }
  }
  if (kind === "ideal")
    return {
      points: [from, to],
      label,
      layer: "topology",
      strokeColor: planColors.ideal,
      strokeWidth: unitMm * 0.68,
      strokeDash: "7,4",
      zIndex: 3,
    }
  let points = [from, to]
  if (kind === "short") points = buildBypassPoints({ from, to, unitMm })
  return {
    points,
    label,
    layer: "failure",
    strokeColor: planColors.failure,
    strokeWidth: unitMm * 0.63,
    strokeDash: "6,4",
    zIndex: 4,
  }
}
