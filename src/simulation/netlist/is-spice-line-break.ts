import { SPICE_TERMINAL_LINE_ENDINGS } from "./spice-terminal-line-endings"

/** SPICE statement scanning also recognizes the Unicode line and paragraph separators. */
const SPICE_LINE_ENDINGS = `${SPICE_TERMINAL_LINE_ENDINGS}\u2028\u2029`

/** Whether the previous character starts a new SPICE statement line. */
export function isSpiceLineBreak(char: string): boolean {
  return SPICE_LINE_ENDINGS.includes(char)
}
