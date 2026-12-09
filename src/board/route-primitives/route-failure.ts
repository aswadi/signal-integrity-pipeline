import type { Viewbox } from "graphics-debug"
import { routeCopperTones } from "./route-copper-tones"
import type { RouteDrawing } from "./route-drawing"
import { routeText } from "./route-text"

/** Keep the failure message within the reserved drawing area. */
const FAILURE_LINE_LIMIT = 3

/** Find at most three line endings at whitespace without breaking identifiers. */
function failureLines({
  message,
  perLine,
}: {
  message: string
  perLine: number
}): string[] {
  const lines: string[] = []
  let start = 0
  while (start < message.length && lines.length < FAILURE_LINE_LIMIT) {
    let boundary = start
    for (
      let end = start + 1;
      end <= Math.min(start + perLine, message.length);
      end++
    ) {
      if ("\r\n\u2028\u2029".includes(message[end - 1])) break
      if (end === message.length || message[end].trim() === "") boundary = end
    }
    if (boundary === start) {
      start++
      continue
    }
    lines.push(message.slice(start, boundary + 1))
    start = boundary + 1
  }
  if (lines.length === 0) return [message]
  return lines
}

/** Wrap the solver's own diagnostic in red inside the reserved region. */
export function routeFailure({
  box,
  message,
}: {
  box: Viewbox
  message: string
}): RouteDrawing["texts"] {
  const width = box.maxX - box.minX
  const size = Math.max(
    1e-5,
    Math.min((box.maxY - box.minY) * 0.06, width / 40),
  )
  const perLine = Math.max(10, Math.floor((width * 0.9) / (size * 0.6)))
  return failureLines({ message, perLine }).map((line, i) =>
    routeText({
      x: box.minX + width * 0.05,
      y: box.maxY - size * (1.6 + i * 1.3),
      text: line.trim(),
      color: routeCopperTones.failure,
      size,
      anchor: "center_left",
    }),
  )
}
