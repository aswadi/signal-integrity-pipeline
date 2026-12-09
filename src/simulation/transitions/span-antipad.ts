import log from "@stdlib/math/base/special/ln/lib/index.js"
import type { PlaneAntipad } from "./plane-antipad"

/** Equivalent coax diameter whose capacitance equals the sum over neighboring plane regions. */
export function spanAntipad({
  planes,
  lowMm,
  highMm,
  diameterMm,
  assumedMm,
}: {
  planes: readonly PlaneAntipad[]
  lowMm: number
  highMm: number
  diameterMm: number
  assumedMm: number
}): number {
  const crossed = planes.filter(
    ({ heightMm }) => heightMm >= lowMm && heightMm <= highMm,
  )
  if (!crossed.length) return assumedMm
  if (crossed.length === 1) return crossed[0].antipadMm

  // Assign each slice of the barrel to the nearest plane with a measured clearance.
  // Coax capacitances add, so weight inverse log diameter ratios by slice length.
  let startMm = lowMm
  let lengthOverLogMm = 0
  for (const [index, plane] of crossed.entries()) {
    const next = crossed[index + 1]
    let endMm = highMm
    if (next) endMm = (plane.heightMm + next.heightMm) / 2
    lengthOverLogMm += (endMm - startMm) / log(plane.antipadMm / diameterMm)
    startMm = endMm
  }
  return diameterMm * Math.exp((highMm - lowMm) / lengthOverLogMm)
}
