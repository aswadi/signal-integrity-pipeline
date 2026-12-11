import { boardPicture } from "../board-picture"
import type { BoardPictureInput } from "./board-picture-input"
import { svgDimensions } from "./svg-dimensions"

/** Both layers as one standalone SVG, for PNG renders and snapshots. */
export function boardPictureSvg({
  circuit,
  drawing,
  width,
  height,
}: Omit<BoardPictureInput, "region">): string {
  const picture = boardPicture({
    circuit,
    drawing,
    width,
    height,
  })
  const dimensions = svgDimensions({ width, height })
  return `<svg ${dimensions} viewBox="0 0 ${width} ${height}">${picture.board}${picture.overlay}</svg>`
}
