import { estimateTextWidthEms } from "./estimate-text-width-ems"

/** Wrap at spaces and split individual words only when they exceed the frame. */
export function wrapPlanText({
  text,
  maxWidthEms,
}: {
  text: string
  maxWidthEms: number
}): string[] {
  const lines: string[] = []
  let line = ""
  for (let word of text.split(" ")) {
    if (estimateTextWidthEms(line + word) <= maxWidthEms) {
      line += `${word} `
      continue
    }
    if (line) lines.push(line.trimEnd())
    while (estimateTextWidthEms(word) > maxWidthEms) {
      let end = 1
      while (estimateTextWidthEms(word.slice(0, end + 1)) <= maxWidthEms) end++
      lines.push(word.slice(0, end))
      word = word.slice(end)
    }
    line = `${word} `
  }
  if (line.trimEnd()) lines.push(line.trimEnd())
  return lines
}
