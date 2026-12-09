/** SVG root attributes shared by both layers and the composed picture. */
export function svgDimensions({
  width,
  height,
}: {
  width: number
  height: number
}): string {
  return `xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"`
}
