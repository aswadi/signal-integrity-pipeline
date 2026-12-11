import type { CopperBounds } from "./copper-bounds"
import type { CopperBox } from "./copper-box"

/** Enclose all channel copper seeds in board XY. */
export function getChannelCopperBounds(
  boxes: readonly CopperBox[],
): CopperBounds | undefined {
  const [firstBox] = boxes
  if (!firstBox) return
  const bounds = { ...firstBox.xy }
  for (const { xy } of boxes) {
    bounds.xmin = Math.min(bounds.xmin, xy.xmin)
    bounds.ymin = Math.min(bounds.ymin, xy.ymin)
    bounds.xmax = Math.max(bounds.xmax, xy.xmax)
    bounds.ymax = Math.max(bounds.ymax, xy.ymax)
  }
  return bounds
}
