import type { Point } from "graphics-debug"

/** A component's outline as a rotated rectangle. */
export function routeOutline(component: {
  center: Point
  width: number
  height: number
  rotation?: number
}): Point[] {
  const ccwRotationRadians = ((component.rotation ?? 0) * Math.PI) / 180
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const x = (sx * component.width) / 2
    const y = (sy * component.height) / 2
    return {
      x:
        component.center.x +
        x * Math.cos(ccwRotationRadians) -
        y * Math.sin(ccwRotationRadians),
      y:
        component.center.y +
        x * Math.sin(ccwRotationRadians) +
        y * Math.cos(ccwRotationRadians),
    }
  })
}
