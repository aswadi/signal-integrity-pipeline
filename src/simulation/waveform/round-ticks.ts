import { roundStep } from "./round-step"

/** A plot-axis tick's numeric position and display label. */
type AxisTick = {
  value: number
  text: string
}

/** Ticks as integer multiples of a round step, so labels never show floating-point noise. */
export function roundTicks({
  low,
  high,
  count,
}: {
  low: number
  high: number
  count: number
}): AxisTick[] {
  const step = roundStep({ range: high - low, count })
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9))
  const first = Math.ceil(low / step - 1e-9)
  return Array.from(
    { length: Math.max(1, Math.floor(high / step + 1e-9) - first + 1) },
    (_, i) => {
      const tick = (first + i) * step
      if (first + i === 0) return { value: tick, text: (0).toFixed(digits) }
      return { value: tick, text: tick.toFixed(digits) }
    },
  )
}
