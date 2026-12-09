import type { Point, Polygon } from "graphics-debug"
import { planColors } from "../plan-visual-types"

/** A contrasting cross marks the middle of a gap or implicated connection. */
export function buildFaultCross({
  point,
  unitMm,
  label,
}: {
  point: Point
  unitMm: number
  label: string
}): Polygon {
  const ends = [
    [-1, -0.65],
    [-0.65, -1],
    [0, -0.35],
    [0.65, -1],
    [1, -0.65],
    [0.35, 0],
    [1, 0.65],
    [0.65, 1],
    [0, 0.35],
    [-0.65, 1],
    [-1, 0.65],
    [-0.35, 0],
  ]
  return {
    points: ends.map(([x, y]) => ({
      x: point.x + x * unitMm,
      y: point.y + y * unitMm,
    })),
    fill: planColors.failure,
    stroke: "#fff",
    strokeWidth: unitMm * 0.22,
    label,
    layer: "failure",
  }
}
