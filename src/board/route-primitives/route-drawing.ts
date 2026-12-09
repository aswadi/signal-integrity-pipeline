import type { GraphicsObject } from "graphics-debug"

/** The primitive lists that the route drawings always provide. */
export type RouteDrawing = GraphicsObject &
  Required<
    Pick<GraphicsObject, "lines" | "circles" | "polygons" | "rects" | "texts">
  >
