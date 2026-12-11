/** Index after the whitespace that starts at the given offset. */
export function skipSpiceWhitespace({
  source,
  start,
}: {
  source: string
  start: number
}): number {
  while (source[start]?.trim() === "") start++
  return start
}
