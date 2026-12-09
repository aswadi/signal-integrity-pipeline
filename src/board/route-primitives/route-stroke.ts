import type { Line, Point } from "graphics-debug"
import { routeCopperTones } from "./route-copper-tones"

/** Copper with its layer in the stroke: top solid, inner layers hollow, bottom dimmed. */
export function routeStroke({
  points,
  color,
  width,
  layer,
  label,
}: {
  points: Point[]
  color: string
  width: number
  layer: string
  label?: string
}): Line[] {
  const line = {
    points,
    strokeColor: color,
    strokeWidth: width,
    label,
  }
  if (layer === "top") return [line]
  if (layer === "bottom")
    return [
      line,
      {
        points,
        strokeColor: "rgba(11, 15, 19, 0.5)",
        strokeWidth: width,
        label,
      },
    ]
  return [
    line,
    {
      points,
      strokeColor: routeCopperTones.halo,
      strokeWidth: width * 0.45,
      label,
    },
  ]
}
