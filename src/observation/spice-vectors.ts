import { fail } from "./diagnostics"
import { isSpiceWhitespace } from "./is-spice-whitespace"
import { skipWord } from "./skip-word"
import type { SpiceVector } from "./spice-vector"
import { LINE_SEPARATOR, MINIMUM_WAVEFORM_SIZE } from "./spice-vector-format"

/** JavaScript line boundaries accepted when searching for ASCII raw file section labels. */
const LINE_ENDINGS = "\n\r\u2028\u2029"

const INVALID_SAMPLE_FIELDS =
  "Expected one finite value per ngspice vector and sample"

/** Read real, ASCII ngspice batch vectors without assuming the engine's variable order. */
export function parseSpiceVectors(text: string): SpiceVector[] {
  const header = splitSpiceSection({ text, label: "Values:" })
  const count = spiceCount({ text: header[0], label: "No. Variables:" })
  const points = spiceCount({ text: header[0], label: "No. Points:" })
  if (
    header.length !== 2 ||
    !hasRealFlags(header[0]) ||
    !isWaveformSize(count) ||
    !isWaveformSize(points)
  ) {
    fail(
      "waveform",
      "Expected real ASCII ngspice vectors with at least two samples",
    )
  }
  const variableSection = splitSpiceSection({
    text: header[0],
    label: "Variables:",
  })[1]
  const declarations = variableSection?.trim().split(LINE_SEPARATOR) ?? []
  const vectors = declarations.map((line, position) =>
    spiceVariable({ line, position }),
  )
  const uniqueNames = new Set(vectors.map((vector) => vector.name))
  if (vectors.length !== count || uniqueNames.size !== count) {
    fail("waveform", "Invalid ngspice variable count or duplicate name")
  }
  const nextField = spiceFieldReader(header[1])
  let indicesMatch = true
  for (let sample = 0; sample < points; sample++) {
    if (readSample(nextField) !== sample) indicesMatch = false
    for (const vector of vectors) vector.values.push(readSample(nextField))
  }
  if (nextField() !== undefined) fail("waveform", INVALID_SAMPLE_FIELDS)
  if (!indicesMatch) fail("waveform", "Invalid ngspice sample index")
  return vectors
}

/** A missing field also converts to NaN and indicates a truncated capture. */
function readSample(nextField: () => string | undefined): number {
  const value = Number(nextField())
  if (!Number.isFinite(value)) fail("waveform", INVALID_SAMPLE_FIELDS)
  return value
}

/** Check that the raw header declares a usable integer count. */
function isWaveformSize(count: number): boolean {
  return Number.isSafeInteger(count) && count >= MINIMUM_WAVEFORM_SIZE
}

/** Read one ordered variable declaration before its samples are available. */
function spiceVariable({
  line,
  position,
}: {
  line: string
  position: number
}): SpiceVector {
  const nextField = spiceFieldReader(line)
  const index = nextField()
  const name = nextField()
  const type = nextField()
  if (
    Number(index) !== position ||
    !name ||
    !type ||
    nextField() !== undefined
  ) {
    return fail("waveform", "Invalid ngspice variable declaration")
  }
  return { name: name.toLowerCase(), type, values: [] }
}

/** Split on standalone section labels, leaving any line break after each label in the next section. */
function splitSpiceSection({
  text,
  label,
}: {
  text: string
  label: string
}): string[] {
  const sections: string[] = []
  let sectionStart = 0
  for (const start of spiceFieldStarts({ text, label })) {
    const end = whitespaceLineEnd({ text, start: start + label.length })
    if (end === undefined) continue
    sections.push(text.slice(sectionStart, start))
    sectionStart = end
  }
  sections.push(text.slice(sectionStart))
  return sections
}

/** Read the first line for this count that contains only an unsigned integer and whitespace. */
function spiceCount({ text, label }: { text: string; label: string }): number {
  for (const field of spiceFieldStarts({ text, label })) {
    const start = skipWhitespace({ text, start: field + label.length })
    let end = start
    while (text[end] >= "0" && text[end] <= "9") end++
    if (end > start && whitespaceLineEnd({ text, start: end }) !== undefined)
      return Number(text.slice(start, end))
  }
  return NaN
}

/** Check for a real-valued ASCII waveform header. */
function hasRealFlags(text: string): boolean {
  for (const field of spiceFieldStarts({ text, label: "Flags:" })) {
    const start = skipWhitespace({ text, start: field + "Flags:".length })
    if (!text.startsWith("real", start)) continue
    if (whitespaceLineEnd({ text, start: start + "real".length }) !== undefined)
      return true
  }
  return false
}

/** Find exact labels at the start of any JavaScript line. */
function* spiceFieldStarts({
  text,
  label,
}: {
  text: string
  label: string
}): Generator<number> {
  for (
    let start = text.indexOf(label);
    start !== -1;
    start = text.indexOf(label, start + label.length)
  ) {
    if (start === 0 || isLineBreak(text[start - 1])) yield start
  }
}

/** Find the last line boundary in the whitespace after a field. */
function whitespaceLineEnd({
  text,
  start,
}: {
  text: string
  start: number
}): number | undefined {
  let end: number | undefined
  for (let i = start; i < text.length; i++) {
    if (text[i].trim() !== "") return end
    if (isLineBreak(text[i])) end = i
  }
  return text.length
}

/** Recognize all JavaScript line terminators. */
function isLineBreak(character: string): boolean {
  return LINE_ENDINGS.includes(character)
}

/** Read one whitespace-delimited field at a time from declarations or samples. */
function spiceFieldReader(text: string): () => string | undefined {
  let end = 0
  return () => {
    const start = skipWhitespace({ text, start: end })
    if (start === text.length) return undefined
    end = skipWord({ text, start })
    return text.slice(start, end)
  }
}

/** Advance to the next non-whitespace character or the end of the string. */
function skipWhitespace({
  text,
  start,
}: {
  text: string
  start: number
}): number {
  while (start < text.length && isSpiceWhitespace(text.charCodeAt(start)))
    start++
  return start
}
