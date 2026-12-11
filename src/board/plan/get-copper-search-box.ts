import type { Viewbox } from "graphics-debug"
import type { Scope } from "../../model"

/** Expand the scope's channel copper bounds by the search gap within the board. */
/** @internal */
export function getCopperSearchBox({
  board,
  copperScope,
}: {
  board: Viewbox
  copperScope: Scope
}): Viewbox | undefined {
  const { channelCopperBounds, nearbyGapMm } = copperScope
  if (!channelCopperBounds) return
  return {
    minX: Math.max(board.minX, channelCopperBounds.xmin - nearbyGapMm),
    maxX: Math.min(board.maxX, channelCopperBounds.xmax + nearbyGapMm),
    minY: Math.max(board.minY, channelCopperBounds.ymin - nearbyGapMm),
    maxY: Math.min(board.maxY, channelCopperBounds.ymax + nearbyGapMm),
  }
}
