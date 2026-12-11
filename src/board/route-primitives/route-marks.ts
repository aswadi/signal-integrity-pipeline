import type { Point } from "graphics-debug"
import { routeCircle } from "./route-circle"
import { routeCopperTones } from "./route-copper-tones"
import type { RouteDrawing } from "./route-drawing"
import { routePointSpacing } from "./route-point-spacing"

/** One placed driver or receiver and its drawing style. */
interface RouteMark {
  point: Point
  color: string
  driver: boolean
  label?: string
}

/** Pin marks over a halo, sized to fit the closest two distinct endpoints. */
export function routeMarks({
  marks,
  unit,
}: {
  marks: readonly RouteMark[]
  unit: number
}): RouteDrawing["polygons"] {
  const radius = Math.min(
    unit * 1.1,
    routePointSpacing(marks.map((mark) => mark.point)) * 0.38,
  )
  return marks.flatMap<RouteDrawing["polygons"][number]>(
    ({ point, color, driver, label }) => {
      const halo = {
        points: routeCircle({ center: point, radius: radius * 1.25 }),
        fill: routeCopperTones.halo,
        stroke: "none",
        label,
      }
      if (driver)
        return [
          halo,
          {
            points: routeCircle({ center: point, radius }),
            fill: color,
            stroke: "none",
            label,
          },
        ]
      return [
        halo,
        {
          points: routeCircle({ center: point, radius: radius * 0.8 }),
          stroke: color,
          strokeWidth: radius * 0.4,
          label,
        },
      ]
    },
  )
}
