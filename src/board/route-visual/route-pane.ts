import type { GraphicsObject, Viewbox } from "graphics-debug"
import { routeCanvas } from "../route-visual-primitives"
import { routeTones } from "../route-visual-view"

/** An opaque pane: a thick line at zIndex -1 fills it, because graphics-debug paints every line before other shapes. */
export function routePane({
  box,
  edge = routeTones.paneEdge,
}: {
  box: Viewbox
  edge?: string
}): GraphicsObject {
  const drawing = routeCanvas()
  const middle = (box.minY + box.maxY) / 2
  drawing.lines!.push({
    points: [
      { x: box.minX, y: middle },
      { x: box.maxX, y: middle },
    ],
    strokeColor: routeTones.pane,
    strokeWidth: box.maxY - box.minY,
    zIndex: -1,
  })
  drawing.polygons!.push({
    points: [
      { x: box.minX, y: box.minY },
      { x: box.maxX, y: box.minY },
      { x: box.maxX, y: box.maxY },
      { x: box.minX, y: box.maxY },
    ],
    stroke: edge,
    strokeWidth: Math.max(box.maxX - box.minX, box.maxY - box.minY) * 0.003,
  })
  return drawing
}
