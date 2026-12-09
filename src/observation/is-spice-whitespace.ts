/** ASCII whitespace is space or a control character from tab through carriage return. */
const ASCII_SPACE = 32

const ASCII_TAB = 9

const ASCII_CARRIAGE_RETURN = 13

const ASCII_MAX = 127

/** Most raw files contain only ASCII. Retain the accepted Unicode whitespace for other inputs. */
export function isSpiceWhitespace(code: number): boolean {
  if (code > ASCII_MAX) return String.fromCharCode(code).trim() === ""
  return (
    code === ASCII_SPACE || (code >= ASCII_TAB && code <= ASCII_CARRIAGE_RETURN)
  )
}
