/** Estimate sans-serif glyph widths in ems for the header and board labels. */
export function estimateTextWidthEms(text: string): number {
  let widthEms = 0
  for (const char of text) {
    if (" .,:;!'ijlI|·".includes(char)) widthEms += 0.34
    else if ("mwMW@".includes(char) || char > "~") widthEms += 1
    else if (char.toUpperCase() === char) widthEms += 0.74
    else widthEms += 0.61
  }
  return widthEms
}
