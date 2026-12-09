import log from "@stdlib/math/base/special/ln/lib/index.js"
import { MM_PER_METRE, VACUUM_PERMITTIVITY } from "./barrel-constants"

/** Coaxial capacitance of a barrel or short open stub. */
export function barrelCapacitance({
  height,
  diameter,
  antipad,
  er,
}: {
  height: number
  diameter: number
  antipad: number
  er: number
}): number {
  return (
    (2 * Math.PI * VACUUM_PERMITTIVITY * er * height) /
    MM_PER_METRE /
    log(antipad / diameter)
  )
}
