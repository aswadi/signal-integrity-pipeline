import type { Polygon } from "graphics-debug"
import type { SourcePortId } from "../ids"
import { type PlanVisualEndpoint, planColors } from "../plan-visual-types"
import { buildRing } from "./build-ring"
import { getDirection } from "./get-direction"
import type { PlanPort } from "./index-plan-ports"
import { offsetPoint } from "./offset-point"

/** Triangle, white-center receiver target, or open diamond. */
export function buildEndpointShape({
  point,
  endpoint,
  radiusMm,
  ports,
}: {
  point: PlanPort
  endpoint: PlanVisualEndpoint
  radiusMm: number
  ports: ReadonlyMap<SourcePortId, PlanPort>
}): Polygon[] {
  const { kind, label, color, towardSourcePortId } = endpoint
  const layer = "endpoints"
  if (kind === "driver") {
    const axis = getDirection({
      from: point,
      to: ports.get(towardSourcePortId || ""),
    })
    const points = [
      [1, 0],
      [-0.78, 0.88],
      [-0.78, -0.88],
    ].map(([along, across]) =>
      offsetPoint({
        point,
        axis,
        along: along * radiusMm,
        across: across * radiusMm,
      }),
    )
    return [
      {
        points,
        fill: "#fff",
        stroke: "#fff",
        strokeWidth: radiusMm * 0.62,
        layer,
        label,
      },
      {
        points,
        fill: color,
        stroke: planColors.ink,
        strokeWidth: radiusMm * 0.17,
        layer,
        label,
      },
    ]
  }
  if (kind === "receiver")
    return [
      {
        points: buildRing({ center: point, radiusMm: radiusMm * 1.19 }),
        fill: "#fff",
        stroke: "none",
        layer,
        label,
      },
      {
        points: buildRing({ center: point, radiusMm: radiusMm * 0.85 }),
        fill: "#fff",
        stroke: color,
        strokeWidth: radiusMm * 0.33,
        layer,
        label,
      },
      {
        points: buildRing({ center: point, radiusMm: radiusMm * 0.23 }),
        fill: color,
        stroke: "none",
        layer,
        label,
      },
    ]
  let markerHalfWidthMm = radiusMm
  if (kind === "extraTraceEnd") markerHalfWidthMm *= 0.8
  return [
    {
      points: [
        { x: point.x + markerHalfWidthMm, y: point.y },
        { x: point.x, y: point.y + markerHalfWidthMm },
        { x: point.x - markerHalfWidthMm, y: point.y },
        { x: point.x, y: point.y - markerHalfWidthMm },
      ],
      fill: "#fff",
      stroke: color,
      strokeWidth: radiusMm * 0.25,
      layer,
      label,
    },
  ]
}
