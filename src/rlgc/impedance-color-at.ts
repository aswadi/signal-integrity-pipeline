/** Keep the impedance legend and strip on the same sky, lime and orange scale. */
const IMPEDANCE_COLOR_STOPS = [
  [56, 189, 248],
  [163, 230, 53],
  [251, 146, 60],
]

/** Sample the display gradient directly so scale swatches round consistently. */
export function impedanceColorAt(t: number): string {
  const stops = IMPEDANCE_COLOR_STOPS
  let start = 1
  let u = t * 2 - 1
  if (t < 0.5) {
    start = 0
    u = t * 2
  }
  const a = stops[start]
  const b = stops[start + 1]
  return `rgb(${a.map((channel, i) => Math.round(channel + (b[i] - channel) * u)).join(", ")})`
}
