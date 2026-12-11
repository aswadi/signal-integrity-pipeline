/** Group the words for a count by number. */
export function formatCount({
  count,
  noun,
}: {
  count: number
  noun: string
}): string {
  if (count === 1) return `1 ${noun}`
  return `${count} ${noun}s`
}
