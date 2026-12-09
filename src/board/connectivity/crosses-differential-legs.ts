/** Check the same leg boundary for a physical or a source-level passive bridge. */
export function crossesDifferentialLegs<T>({
  from,
  to,
  differential,
}: {
  from: T
  to: T
  differential: readonly {
    positive: ReadonlySet<T>
    negative: ReadonlySet<T>
  }[]
}): boolean {
  return differential.some(
    ({ positive, negative }) =>
      (positive.has(from) && negative.has(to)) ||
      (positive.has(to) && negative.has(from)),
  )
}
