import type { Point, Polygon } from "graphics-debug"
import { buildBypassPoints } from "./plan/build-bypass-points"
import { buildFaultCross } from "./plan/build-fault-cross"
import { getDirection } from "./plan/get-direction"
import { offsetPoint } from "./plan/offset-point"
import { type PlanOverlay, planColors } from "./plan-visual-types"

/** Physical passives connect their pads through a framed body. */
export function buildOverlayShapes({
  overlay,
  from,
  to,
  unitMm,
}: {
  overlay: PlanOverlay
  from: Point
  to: Point
  unitMm: number
}): Polygon[] {
  const { kind, label } = overlay
  const axis = getDirection({ from, to })
  const point = offsetPoint({ point: from, axis, along: axis.lengthMm / 2 })
  if (kind === "short")
    return [
      buildFaultCross({
        point: buildBypassPoints({ from, to, unitMm })[1],
        unitMm,
        label,
      }),
    ]
  if (kind === "missing") return [buildFaultCross({ point, unitMm, label })]
  if (kind !== "series" || axis.lengthMm === 0) return []
  const halfLengthMm = axis.lengthMm / 2
  const points = [
    [-halfLengthMm, -unitMm],
    [halfLengthMm, -unitMm],
    [halfLengthMm, unitMm],
    [-halfLengthMm, unitMm],
  ].map(([along, across]) => offsetPoint({ point, axis, along, across }))
  return [
    {
      points,
      fill: "rgba(254,243,199,0.24)",
      stroke: planColors.series,
      strokeWidth: unitMm * 0.32,
      label,
      layer: "topology",
    },
  ]
}
