import type { RouteEnergy } from "../route-energy"
import { spiceCoefficient } from "./spice-coefficient"

/** Minimum meaningful shunt capacitance. */
const MIN_SHUNT_CAPACITANCE = 1e-23

/** Numerical tolerance for energy pivots and diagonal dominance. */
const NEGATIVE_ENERGY_TOLERANCE = 1e-20

/** Tiny modal pivots carry negligible energy and are omitted. */
const MIN_MODAL_CAPACITANCE = 1e-24

/** Ignore modal voltage and current weights below this magnitude. */
const MIN_MODAL_WEIGHT = 1e-12

/** Sparse realization for symmetric diagonally dominant energy matrices, including positive mutual entries. */
export function shuntEnergy({
  tag,
  nodes,
  matrix,
  rate,
}: {
  tag: string
  nodes: string[]
  matrix: RouteEnergy
  rate?: number
}): string[] {
  const lines: string[] = []
  const remainder = matrix.rows.map((row, i) => {
    const self = row.get(i) ?? 0
    const coupling = matrix.entries(i).reduce((total, [j, coefficient]) => {
      if (i === j) return total
      return total + Math.abs(coefficient)
    }, 0)
    return self - coupling
  })
  if (
    remainder.some((coefficient) => coefficient < -NEGATIVE_ENERGY_TOLERANCE)
  ) {
    return modalShunt({ tag, nodes, matrix, rate })
  }
  if (rate) return dielectricShunt({ tag, nodes, matrix, remainder, rate })
  const terms: {
    a: string
    b: string
    c: number
    sum: boolean
  }[] = nodes.map((node, i) => ({
    a: node,
    b: "0",
    c: Math.max(0, remainder[i]),
    sum: false,
  }))
  for (let i = 0; i < nodes.length; i++) {
    for (const [j, coefficient] of matrix.entries(i)) {
      if (j <= i || !(Math.abs(coefficient) > MIN_SHUNT_CAPACITANCE)) continue
      terms.push({
        a: nodes[i],
        b: nodes[j],
        c: Math.abs(coefficient),
        sum: coefficient > 0,
      })
    }
  }
  for (const [i, term] of terms.entries()) {
    if (term.c <= MIN_SHUNT_CAPACITANCE || (!term.sum && term.a === term.b))
      continue
    const name = `${tag}S${i}`
    let reference = term.b
    let node = term.a
    if (term.sum) {
      reference = "0"
      node = `${name}b`
      lines.push(
        `E${name} ${name}a ${term.a} ${term.b} 0 1`,
        `V${name} ${name}a ${name}b 0`,
      )
    }
    lines.push(`C${name} ${node} ${reference} ${spiceCoefficient(term.c)}`)
    if (term.sum) lines.push(`F${name}b ${term.b} 0 V${name} 1`)
  }
  return lines
}

/** Share the terminal's RC state and preserve its diagonal through serialization. */
function dielectricShunt({
  tag,
  nodes,
  matrix,
  remainder,
  rate,
}: {
  tag: string
  nodes: string[]
  matrix: RouteEnergy
  remainder: number[]
  rate: number
}): string[] {
  const grounded = remainder.map((coefficient) => {
    if (coefficient > MIN_SHUNT_CAPACITANCE) return coefficient
    return 0
  })
  const diagonalGains = nodes.map((): string[] => [])
  const mutual: string[] = []
  for (const [i, node] of nodes.entries()) {
    for (const [j, coefficient] of matrix.entries(i)) {
      const coupling = Math.abs(coefficient)
      if (j <= i || coupling <= MIN_SHUNT_CAPACITANCE) continue
      const other = nodes[j]
      if (node === "0" || other === "0") {
        grounded[i] += coupling
        grounded[j] += coupling
        continue
      }
      const magnitude = spiceCoefficient(rate * coupling)
      diagonalGains[i].push(magnitude)
      diagonalGains[j].push(magnitude)
      let gain = magnitude
      if (coefficient < 0) gain = `-${magnitude}`
      mutual.push(
        `G${tag}S${i}_${j} ${node} 0 ${tag}S${j}c 0 ${gain}`,
        `G${tag}S${j}_${i} ${other} 0 ${tag}S${i}c 0 ${gain}`,
      )
    }
  }
  const lines: string[] = []
  const timeConstant = spiceCoefficient(1 / rate)
  for (const [i, node] of nodes.entries()) {
    if (node === "0") continue
    const capacitance = grounded[i]
    const name = `${tag}S${i}`
    const state = `${name}c`
    const gains = diagonalGains[i]
    if (gains.length > 0) {
      if (capacitance > 0) gains.push(spiceCoefficient(rate * capacitance))
      // Leave the sum in both expressions so another decimal rounding cannot
      // erode the diagonal or give coupled RC states different time constants.
      const sum = gains.join("+")
      lines.push(
        `C${name} ${node} ${state} {${timeConstant}*(${sum})}`,
        `R${name} ${state} 0 {1/(${sum})}`,
      )
      continue
    }
    if (capacitance === 0) continue
    lines.push(
      `C${name} ${node} ${state} ${spiceCoefficient(capacitance)}`,
      `R${name} ${state} 0 ${spiceCoefficient(1 / (rate * capacitance))}`,
    )
  }
  return [...lines, ...mutual]
}

/** LDL energy factors realize a PSD dielectric-loss matrix even when it is not a Maxwell matrix. */
function modalShunt({
  tag,
  nodes,
  matrix,
  rate,
}: {
  tag: string
  nodes: string[]
  matrix: RouteEnergy
  rate?: number
}): string[] {
  const lines: string[] = []
  const residual = matrix.rows.map((row) =>
    nodes.map((_, j) => row.get(j) ?? 0),
  )
  for (let mode = 0; mode < nodes.length; mode++) {
    const capacitance = residual[mode][mode]
    if (capacitance < -NEGATIVE_ENERGY_TOLERANCE)
      throw new Error(`${tag}: negative energy pivot`)
    if (capacitance <= MIN_MODAL_CAPACITANCE) continue
    const weights = residual.map((row, i) => {
      if (i < mode) return 0
      return row[mode] / capacitance
    })
    const expression = weights
      .flatMap((weight, i) => {
        if (nodes[i] === "0" || Math.abs(weight) < MIN_MODAL_WEIGHT) return []
        return [`${spiceCoefficient(weight)}*v(${nodes[i]})`]
      })
      .join("+")
    if (expression) {
      const name = `${tag}M${mode}`
      let end = "0"
      if (rate) end = `${name}c`
      lines.push(
        `E${name} ${name}a 0 value={${expression}}`,
        `V${name} ${name}a ${name}b 0`,
        `C${name} ${name}b ${end} ${spiceCoefficient(capacitance)}`,
      )
      if (rate)
        lines.push(
          `R${name} ${name}c 0 ${spiceCoefficient(1 / (rate * capacitance))}`,
        )
      for (const [i, weight] of weights.entries()) {
        if (nodes[i] === "0" || !(Math.abs(weight) >= MIN_MODAL_WEIGHT))
          continue
        lines.push(
          `F${name}_${i} ${nodes[i]} 0 V${name} ${spiceCoefficient(weight)}`,
        )
      }
    }
    for (let i = mode + 1; i < nodes.length; i++) {
      for (let j = mode + 1; j < nodes.length; j++) {
        residual[i][j] -= capacitance * weights[i] * weights[j]
      }
    }
  }
  return lines
}
