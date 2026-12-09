import type { ReferencePour } from "../copper-geometry-types"
import type { CopperPoint } from "../geometry/types"
import { measureChordDistanceMm } from "./measure-chord-distance-mm"

/** The distance from the wire centerline to the copper outline, including holes. */
export function measurePourGapMm({
  point,
  pour,
}: {
  point: CopperPoint
  pour: ReferencePour
}): number {
  let gapMm = Infinity
  for (const ring of pour.polygon) {
    for (const [index, startPoint] of ring.entries()) {
      const endPoint = ring[(index + 1) % ring.length]
      gapMm = Math.min(
        gapMm,
        measureChordDistanceMm({ point, startPoint, endPoint }),
      )
    }
  }
  return gapMm
}
