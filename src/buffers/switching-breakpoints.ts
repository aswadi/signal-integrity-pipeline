/** Allow 0.1% of a full-scale pullup or pulldown coefficient as interpolation error. */
const DEFAULT_SWITCHING_COEFFICIENT_TOLERANCE = 1e-3

/** A time and dimensionless coefficient from one SPICE PWL knot. */
type SwitchingPoint = { timeSeconds: number; coefficient: number }

/** The two retained indices of a candidate interpolation segment. */
type PointRange = [first: number, last: number]

/** Bound vertical interpolation error by splitting at the first worst knot. */
function retainWithinTolerance({
  points,
  first,
  last,
  tolerance,
}: {
  points: readonly SwitchingPoint[]
  first: number
  last: number
  tolerance: number
}): number[] {
  const splits: number[] = []
  const pending: PointRange[] = [[first, last]]
  while (pending.length) {
    const [left, right] = pending.pop()!
    if (right - left < 2) continue
    const start = points[left]
    const stop = points[right]
    const slope =
      (stop.coefficient - start.coefficient) /
      (stop.timeSeconds - start.timeSeconds)
    let worstError = tolerance
    let split = left
    for (let index = left + 1; index < right; index++) {
      const { timeSeconds, coefficient } = points[index]
      const interpolated =
        start.coefficient + slope * (timeSeconds - start.timeSeconds)
      const error = Math.abs(coefficient - interpolated)
      if (error <= worstError) continue
      worstError = error
      split = index
    }
    if (split === left) continue
    splits.push(split)
    pending.push([left, split], [split, right])
  }
  return splits
}

/** Keep extrema, hold boundaries and both sides of any instantaneous edge at exact times. */
function retainSwitchingPoints({
  points,
  tolerance,
}: {
  points: readonly SwitchingPoint[]
  tolerance: number
}): Set<number> {
  const last = points.length - 1
  const retained = new Set([0])
  let first = 0
  for (let index = 1; index <= last; index++) {
    const before = points[index - 1]
    const point = points[index]
    const after = points[index + 1]
    if (
      index < last &&
      before.timeSeconds < point.timeSeconds &&
      point.timeSeconds < after.timeSeconds &&
      Math.sign(point.coefficient - before.coefficient) ===
        Math.sign(after.coefficient - point.coefficient)
    ) {
      continue
    }
    retained.add(index)
    const splits = retainWithinTolerance({
      points,
      first,
      last: index,
      tolerance,
    })
    for (const split of splits) retained.add(split)
    first = index
  }
  return retained
}

/** Rewrite only the pinned converter's single-line switching-coefficient sources. */
function thinSwitchingLine({
  line,
  tolerance,
}: {
  line: string
  tolerance: number
}): string {
  if (!line.startsWith("VKU") && !line.startsWith("VKD")) return line
  const marker = " PWL("
  const opening = line.indexOf(marker)
  if (opening === -1 || !line.endsWith(")")) return line
  const start = opening + marker.length
  const tokens = line.slice(start, -1).split(" ")
  const points: SwitchingPoint[] = []
  for (let index = 0; index < tokens.length; index += 2) {
    points.push({
      timeSeconds: Number(tokens[index]),
      coefficient: Number(tokens[index + 1]),
    })
  }
  if (points.length <= 2) return line
  const retained = retainSwitchingPoints({ points, tolerance })
  if (retained.size === points.length) return line
  const body = tokens.filter((_, index) => retained.has(Math.floor(index / 2)))
  return `${line.slice(0, start)}${body.join(" ")})`
}

/** Reject invalid explicit tolerances before planning or simplifying IBIS sources. */
export function validateIbisSwitchingCoefficientTolerance(
  tolerance: number | undefined,
): void {
  if (tolerance === undefined) return
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError(
      "ibisSwitchingCoefficientTolerance must be finite and nonnegative",
    )
  }
}

/** Simplify the compiled IBIS sources before assembly creates ngspice breakpoints. */
export function thinIbisSwitchingBreakpoints({
  source,
  tolerance = DEFAULT_SWITCHING_COEFFICIENT_TOLERANCE,
}: {
  source: string
  tolerance?: number
}): string {
  validateIbisSwitchingCoefficientTolerance(tolerance)
  if (tolerance === 0) return source
  return source
    .split("\n")
    .map((line) => thinSwitchingLine({ line, tolerance }))
    .join("\n")
}
