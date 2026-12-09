import { subcircuitNameRange } from "./subcircuit-name-range"

/** Read the subcircuit name from a single unindented SPICE declaration. */
export function spiceSubcircuitName(line: string): string | undefined {
  const name = subcircuitNameRange({ text: line, start: 0 })
  return name && line.slice(name.start, name.end)
}
