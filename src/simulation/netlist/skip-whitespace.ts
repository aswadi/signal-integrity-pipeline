/** Advance across whitespace recognized by JavaScript's string trimming. */
export function skipWhitespace({
  text,
  start,
}: {
  text: string
  start: number
}): number {
  while (start < text.length && text[start].trim() === "") start++
  return start
}
