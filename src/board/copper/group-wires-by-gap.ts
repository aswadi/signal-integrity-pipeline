import type { TraceWire } from "../copper-geometry-types"

/** Set of wires grouped by the gap between their lateral edges. */
export type WireGroup = TraceWire[]

/** Wire groups ordered along the lateral axis. */
type WireGroups = WireGroup[]

/** Partition laterally ordered wire intervals, tracking each group's full extent. */
export function groupWiresByGap({
  wires,
  gapMm,
}: {
  wires: readonly TraceWire[]
  gapMm: number
}): WireGroups {
  const ordered = wires.toSorted(
    (a, b) =>
      a.lateralOffsetMm - a.widthMm / 2 - (b.lateralOffsetMm - b.widthMm / 2) ||
      a.wireIndex - b.wireIndex,
  )
  const groups: WireGroups = []
  let group: WireGroup = []
  let groupMaxMm = -Infinity
  for (const wire of ordered) {
    const minMm = wire.lateralOffsetMm - wire.widthMm / 2
    if (minMm - groupMaxMm > gapMm) {
      group = []
      groups.push(group)
      groupMaxMm = -Infinity
    }
    group.push(wire)
    groupMaxMm = Math.max(groupMaxMm, wire.lateralOffsetMm + wire.widthMm / 2)
  }
  return groups
}
