import type { Viewbox } from "graphics-debug"
import type { RouteDrawing } from "./route-primitives/route-drawing"

/** Create the invisible camera rectangle used by the stage renderer. */
export function routeCanvas(frame?: { camera: Viewbox }): RouteDrawing {
  const rects: RouteDrawing["rects"] = []
  if (frame) {
    const { minX, minY, maxX, maxY } = frame.camera
    rects.push({
      center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
      width: maxX - minX,
      height: maxY - minY,
      fill: "none",
      stroke: "none",
      label: "camera",
    })
  }
  return {
    coordinateSystem: "cartesian",
    lines: [],
    circles: [],
    polygons: [],
    rects,
    texts: [],
  }
}
