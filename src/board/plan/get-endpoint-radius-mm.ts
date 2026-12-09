import type { Point } from "graphics-debug"
import { getDirection } from "./get-direction"

/** A glyph radius that fits the two closest distinct active contacts. */
export function getEndpointRadiusMm({
  ports,
  unitMm,
}: {
  ports: readonly Point[]
  unitMm: number
}): number {
  let radiusMm = unitMm * 1.42
  for (const [index, from] of ports.entries())
    for (const to of ports.slice(index + 1)) {
      const { lengthMm } = getDirection({ from, to })
      if (lengthMm > 0) radiusMm = Math.min(radiusMm, lengthMm * 0.38)
    }
  return radiusMm
}
