import type { GraphicsObject, NinePointAnchor } from "graphics-debug"

/** One label on a route drawing. */
type RouteText = NonNullable<GraphicsObject["texts"]>[number]

/** Small world-unit text; drawn only where a number cannot be shown by shape or colour. */
export function routeText({
  x,
  y,
  text,
  color,
  size,
  anchor = "center",
}: {
  x: number
  y: number
  text: string
  color: string
  size: number
  anchor?: NinePointAnchor
}): RouteText {
  return {
    x,
    y,
    text,
    color,
    fontSize: size,
    anchorSide: anchor,
  }
}
