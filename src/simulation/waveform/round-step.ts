/** A round step (1, 2 or 5 × 10ⁿ) giving about `count` intervals. */
export function roundStep({
  range,
  count,
}: {
  range: number
  count: number
}): number {
  const raw = Math.max(range, 1e-30) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10]
    .map((factor) => factor * power)
    .find((step) => step >= raw)!
}
