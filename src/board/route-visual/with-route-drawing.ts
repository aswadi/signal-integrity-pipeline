import type { GraphicsObject } from "graphics-debug"
import type { RouteDrawing } from "../route-primitives/route-drawing"

/** Add the overlay's primitives after the drawing's existing primitives. */
export function withRouteDrawing<Drawing extends GraphicsObject>({
  drawing,
  overlay,
}: {
  drawing: Drawing
  overlay: GraphicsObject
}): Drawing & Pick<RouteDrawing, "lines" | "polygons" | "rects" | "texts"> {
  return {
    ...drawing,
    lines: [...drawing.lines!, ...overlay.lines!],
    polygons: [...drawing.polygons!, ...overlay.polygons!],
    rects: [...drawing.rects!, ...overlay.rects!],
    texts: [...drawing.texts!, ...overlay.texts!],
  }
}
