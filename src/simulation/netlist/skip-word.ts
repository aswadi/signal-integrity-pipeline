/** Advance to the whitespace after a word, or to the end of the string. */
export function skipWord({
  text,
  start,
}: {
  text: string
  start: number
}): number {
  while (start < text.length && text[start].trim() !== "") start++
  return start
}
