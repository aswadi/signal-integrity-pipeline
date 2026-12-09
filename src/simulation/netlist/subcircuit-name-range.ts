import { skipWhitespace } from "./skip-whitespace"
import { skipWord } from "./skip-word"

/** Start and end offsets in the source text. */
export type StringOffsets = {
  start: number
  end: number
}

const SUBCIRCUIT_DIRECTIVE = ".subckt"

/** Locate the name after an exact directive and a required whitespace separator. */
export function subcircuitNameRange({
  text,
  start,
}: {
  text: string
  start: number
}): StringOffsets | undefined {
  const directiveEnd = start + SUBCIRCUIT_DIRECTIVE.length
  if (text[directiveEnd]?.trim() !== "") return
  for (let i = 0; i < SUBCIRCUIT_DIRECTIVE.length; i++) {
    const expected = SUBCIRCUIT_DIRECTIVE[i]
    if (
      text[start + i] !== expected &&
      text[start + i] !== expected.toUpperCase()
    )
      return
  }
  const nameStart = skipWhitespace({ text, start: directiveEnd })
  if (nameStart === text.length) return
  return { start: nameStart, end: skipWord({ text, start: nameStart }) }
}
