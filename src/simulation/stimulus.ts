// Was src/stimulus.ts.
import type { Snapshot } from "../kernel"
import { fail, type SimulationCode } from "./diagnostics"
import type { RunControls } from "./types"

/** Milliseconds per second. */
const MILLISECONDS_PER_SECOND = 1000

/** The longest bit run estimates half of the lowest significant cycle. */
export function lowestStimulusFrequencyHz(
  stimuli: Snapshot<RunControls["stimuli"]>,
): number {
  let lowest = Infinity
  for (const stimulus of stimuli) {
    const { bits, repeat } = stimulus.transmission_pattern
    let longest = 0
    let first = 0
    let start = 0
    for (let i = 1; i < bits.length; i++) {
      if (bits[i] === bits[start]) continue
      const length = i - start
      if (start === 0) first = length
      longest = Math.max(longest, length)
      start = i
    }
    if (start === 0) {
      if (bits[0] !== String(stimulus.initial_state)) return 0
      continue
    }
    let last = bits.length - start
    if (repeat && bits[0] === bits[start]) last += first
    longest = Math.max(longest, last)
    lowest = Math.min(
      lowest,
      MILLISECONDS_PER_SECOND / (2 * longest * stimulus.bit_duration_ms),
    )
  }
  return lowest
}

/** Public. Normalizes a transmission pattern to a '0'/'1' string. */
export function transmittedBits({
  value,
  code = "stimulus_pattern",
}: {
  value: unknown
  code?: SimulationCode
}): string {
  if (
    Array.isArray(value) &&
    value.length &&
    Array.from(value).every((bit) => bit === 0 || bit === 1)
  ) {
    return value.join("")
  }
  if (
    typeof value === "string" &&
    value.length > 0 &&
    Array.from(value).every((bit) => bit === "0" || bit === "1")
  ) {
    return value
  }
  fail(
    code,
    "A nonempty binary string or array of numeric 0/1 bits is required",
  )
}
