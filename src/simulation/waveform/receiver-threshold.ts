import type { SourcePortId } from "../../board"
import type { IbisSources } from "../../buffers"
import { sha256 } from "../../kernel"
import type { Netlist } from "../../model"
import type { StringOffsets } from "../netlist/subcircuit-name-range"

/** The receivers' input thresholds (IBIS Vinl and Vinh), drawn as the band a signal must cross cleanly. */
export interface ReceiverThreshold {
  low: number
  high: number
}

const thresholdUnits = new Map([
  ["k", 1e3],
  ["K", 1e3],
  ["m", 1e-3],
  ["M", 1e-3],
  ["u", 1e-6],
  ["U", 1e-6],
  ["n", 1e-9],
  ["N", 1e-9],
  ["p", 1e-12],
  ["P", 1e-12],
])

/** Advance over contiguous ASCII digits. */
function digitEnd({ text, start }: { text: string; start: number }): number {
  let end = start
  while (text[end] >= "0" && text[end] <= "9") end++
  return end
}

/** Typical value of an IBIS number with an optional SI suffix (`0.8`, `800m`, `1.2V`). */
function ibisNumber(text: string): number | undefined {
  let start = 0
  if (text[0] === "+" || text[0] === "-") start = 1
  let end = digitEnd({ text, start })
  if (text[end] === ".") {
    const fraction = digitEnd({ text, start: end + 1 })
    if (fraction > end + 1) end = fraction
  }
  if (end === start) return undefined
  if (text[end] === "e" || text[end] === "E") {
    let exponent = end + 1
    if (text[exponent] === "+" || text[exponent] === "-") exponent++
    const exponentEnd = digitEnd({ text, start: exponent })
    if (exponentEnd > exponent) end = exponentEnd
  }
  return Number(text.slice(0, end)) * (thresholdUnits.get(text[end]) ?? 1)
}

/** Advance over contiguous whitespace. */
function skipWhitespace({
  text,
  start,
}: {
  text: string
  start: number
}): number {
  let end = start
  while (end < text.length && text[end].trim() === "") end++
  return end
}

/** Find the end of a model name or a typical-value token. */
function tokenEnd({ text, start }: { text: string; start: number }): number {
  let end = start
  while (end < text.length && text[end].trim() !== "") end++
  return end
}

/** JavaScript line boundaries accepted in IBIS source text. */
const LINE_ENDINGS = "\r\n\u2028\u2029"

/** Find a case-insensitive keyword at a line start, allowing leading whitespace. */
function ibisLinePrefix({
  text,
  prefix,
  from,
}: {
  text: string
  prefix: string
  from: number
}): StringOffsets | undefined {
  for (let start = from; start < text.length; start++) {
    if (start > 0 && !LINE_ENDINGS.includes(text[start - 1])) continue
    const keyword = skipWhitespace({ text, start })
    const end = keyword + prefix.length
    if (text.slice(keyword, end).toLowerCase() === prefix) return { start, end }
    start = keyword
  }
  return undefined
}

/** Find the first section whose initial token is the bound model name. */
function thresholdModel({
  text,
  model,
}: {
  text: string
  model: string
}): string | undefined {
  const name = model.toLowerCase()
  let start = 0
  while (true) {
    const header = ibisLinePrefix({ text, prefix: "[model]", from: start })
    const end = header?.start ?? text.length
    if (
      text
        .slice(
          start,
          Math.min(
            end,
            tokenEnd({
              text,
              start,
            }),
          ),
        )
        .toLowerCase() === name
    )
      return text.slice(start, end)
    if (!header) return undefined
    start = skipWhitespace({ text, start: header.end })
  }
}

/** One keyword's typical value inside this model's section. */
function modelThreshold({
  section,
  name,
}: {
  section: string | undefined
  name: "Vinl" | "Vinh"
}): number | undefined {
  if (section === undefined) return undefined
  const keyword = ibisLinePrefix({
    text: section,
    prefix: name.toLowerCase(),
    from: 0,
  })
  if (!keyword) return undefined
  let start = skipWhitespace({ text: section, start: keyword.end })
  if (section[start] === "=")
    start = skipWhitespace({ text: section, start: start + 1 })
  return ibisNumber(section.slice(start, tokenEnd({ text: section, start })))
}

/**
 * Vinl/Vinh of the bound single-ended receiver models, widened across receivers; none for differential
 * receivers or models without them.
 */
export function receiverThreshold({
  ibisSources,
  models,
  receivers,
}: {
  ibisSources: IbisSources
  models: Netlist["models"]
  receivers: ReadonlySet<SourcePortId>
}): ReceiverThreshold | undefined {
  const texts = Object.values(ibisSources).map((bytes) => {
    if (typeof bytes === "string") return bytes
    return new TextDecoder().decode(bytes)
  })
  const found: ReceiverThreshold[] = []
  for (const model of models) {
    const text = texts.find(
      (candidate) => sha256(candidate) === model.metadata.sourceSha256,
    )
    for (const pin of model.metadata.pins) {
      if (!receivers.has(pin.port)) continue
      if (pin.modelType.toLowerCase().includes("diff")) return undefined
      if (text === undefined) continue
      const section = thresholdModel({ text, model: pin.model })
      const low = modelThreshold({ section, name: "Vinl" })
      const high = modelThreshold({ section, name: "Vinh" })
      if (low !== undefined && high !== undefined) found.push({ low, high })
    }
  }
  if (!found.length) return undefined
  return {
    low: Math.min(...found.map((entry) => entry.low)),
    high: Math.max(...found.map((entry) => entry.high)),
  }
}
