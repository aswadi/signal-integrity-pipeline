import assert from "node:assert/strict"
import { shuntEnergy } from "../../src/simulation/energy/shunt-energy"
import { RouteEnergy } from "../../src/simulation/route-energy"

/** Compile the dielectric pole directly from its energy coefficients. */
export function dielectricPole({
  nodes,
  rows,
  rate,
}: {
  nodes: string[]
  rows: number[][]
  rate: number
}): string[] {
  const matrix = new RouteEnergy({ size: rows.length })
  for (const [row, values] of rows.entries()) {
    for (const [column, coefficient] of values.entries())
      matrix.set({ row, column, coefficient })
  }
  return shuntEnergy({ tag: "T", nodes, matrix, rate })
}

/** Run a linear AC deck and return the maximum magnitude for each expression. */
export function peakAcCurrents({
  elements,
  sweep,
  expressions,
}: {
  elements: string[]
  sweep: string
  expressions: string[]
}): number[] {
  const deck = [
    "Dielectric pole AC response",
    ...elements,
    ".control",
    "set numdgt=16",
    `ac ${sweep}`,
    ...expressions.map((expression) => `print vecmax(mag(${expression}))`),
    "quit",
    ".endc",
    ".end",
    "",
  ].join("\n")
  const result = Bun.spawnSync(["ngspice", "-n", "-b"], {
    stdin: Buffer.from(deck),
  })
  assert.equal(result.exitCode, 0, result.stderr.toString())
  const peaks = result.stdout
    .toString()
    .split("\n")
    .filter((line) => line.startsWith("vecmax("))
    .map((line) => Number(line.split("=").at(-1)))
  assert.equal(peaks.length, expressions.length, result.stderr.toString())
  return peaks
}
