/** Index after the non-whitespace token that starts at the given offset. */
export function spiceTokenEnd({
  source,
  start,
}: {
  source: string
  start: number
}): number {
  while (start < source.length && source[start].trim() !== "") start++
  return start
}
