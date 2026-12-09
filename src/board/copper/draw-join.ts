import type { Line } from "graphics-debug"
import type { WireJoin } from "../copper-geometry-types"
import { planColors } from "../plan-visual-types"
import { toBoardPoint } from "./to-board-point"

/** Outline a dashed ideal join in white to keep it legible against solid copper. */
export function drawJoin({
  join,
  unitMm,
}: {
  join: WireJoin
  unitMm: number
}): Line[] {
  const points = [join.fromPoint, join.toPoint].map(toBoardPoint)
  return [
    { points, strokeColor: "white", strokeWidth: unitMm * 0.48 },
    {
      points,
      strokeColor: planColors.ideal,
      strokeWidth: unitMm * 0.32,
      strokeDash: "2.5,1.5",
    },
  ]
}
