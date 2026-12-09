import { isSpiceWhitespace } from "./is-spice-whitespace"

/** Advance past a field's non-whitespace characters. */
export function skipWord({
  text,
  start,
}: {
  text: string
  start: number
}): number {
  while (start < text.length && !isSpiceWhitespace(text.charCodeAt(start)))
    start++
  return start
}
