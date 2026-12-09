import { impedanceColorAt } from "./impedance-color-at"

/** A three-stop scale (sky, lime, orange) from the lowest to the highest impedance on the board. */
export function impedanceColor({
  impedance,
  low,
  high,
}: {
  impedance: number
  low: number
  high: number
}): string {
  if (!(high > low)) return impedanceColorAt(0.5)
  return impedanceColorAt(
    Math.min(1, Math.max(0, (impedance - low) / (high - low))),
  )
}
