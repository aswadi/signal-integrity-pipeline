import { skinCrossover } from "../../extraction"
import type { RouteEnergy } from "../route-energy"
import { conductorSkinShare } from "./conductor-skin-share"

/** Bound the crossover by retaining even the couplings too small to stamp. */
export function maximumSkinCrossoverRate({
  matrix,
  dc,
  strip,
}: {
  matrix: RouteEnergy
  dc: number[]
  strip: number[]
}): number {
  let maximum = 0
  for (const [i, row] of matrix.rows.entries()) {
    const diagonal = row.get(i) ?? 0
    if (strip[i] <= 0 || diagonal <= 0) continue
    let coupling = 0
    for (const [j, coefficient] of matrix.entries(i)) {
      if (i !== j) coupling += Math.abs(coefficient)
    }
    const own = conductorSkinShare({ strip: strip[i], diagonal, coupling })
    if (own === 0) return Infinity
    maximum = Math.max(
      maximum,
      skinCrossover({ dcResistance: dc[i], skinResistance: own }),
    )
  }
  return maximum
}
