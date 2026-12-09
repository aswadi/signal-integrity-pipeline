import { skipWhitespace } from "./skip-whitespace"
import { skipWord } from "./skip-word"

/** Split whitespace-delimited SPICE fields, retaining an empty field for blank input. */
export function spiceWords(text: string): string[] {
  const words: string[] = []
  let start = skipWhitespace({ text, start: 0 })
  while (start < text.length) {
    const end = skipWord({ text, start })
    words.push(text.slice(start, end))
    start = skipWhitespace({ text, start: end })
  }
  if (!words.length) return [""]
  return words
}
