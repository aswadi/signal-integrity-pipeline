/** Bound the default number of sampled items in dense route drawings. */
const ROUTE_DISPLAY_LIMIT = 160

/** Deterministic display-only sampling; never changes the selected copper or solver input. */
export function routeDisplayItems<T>({
  items,
  limit = ROUTE_DISPLAY_LIMIT,
}: {
  items: readonly T[]
  limit?: number
}): T[] {
  if (items.length <= limit) return [...items]
  return Array.from(
    { length: limit },
    (_, i) => items[Math.round((i * (items.length - 1)) / (limit - 1))],
  )
}
