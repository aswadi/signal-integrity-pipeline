import type { TraceWire } from "../copper-geometry-types"
import type { RouteNet, RouteView } from "../route-visual-view"

/** A net and the distance along it from the start of its unrolled copper. */
type UnrolledRoutePosition = {
  net: RouteNet
  distance: number
}

/** The length of each unrolled net and a lookup from a wire position to a net distance. */
type UnrolledRoutes = {
  lengths: Map<RouteNet, number>
  along: RoutePositionLookup
}

/** A wire's starting distance on its net. */
interface UnrolledWireOffset {
  net: RouteNet
  offset: number
  start: number
}

/** Resolve a wire position into a distance from the start of its net. */
type RoutePositionLookup = (location: {
  id: TraceWire["wireIndex"]
  position: number
}) => UnrolledRoutePosition | undefined

/** Bind a position lookup to the offsets of one unrolled route. */
function routePositionLookup(
  offsets: ReadonlyMap<TraceWire["wireIndex"], UnrolledWireOffset>,
): RoutePositionLookup {
  return ({
    id,
    position,
  }: Parameters<RoutePositionLookup>[0]): UnrolledRoutePosition | undefined => {
    const entry = offsets.get(id)
    if (!entry) return undefined
    return { net: entry.net, distance: entry.offset + position - entry.start }
  }
}

/** Selected section wires laid end to end per net, so a position on a wire becomes a distance along its net. */
export function routeUnrolled({
  view,
  wires,
}: {
  view: RouteView
  wires: readonly Pick<
    TraceWire,
    | "wireIndex"
    | "pcbTraceId"
    | "sourceTraceId"
    | "longitudinalMinMm"
    | "longitudinalMaxMm"
  >[]
}): UnrolledRoutes {
  const lengths = new Map<RouteNet, number>()
  const offsets = new Map<TraceWire["wireIndex"], UnrolledWireOffset>()
  for (const wire of wires) {
    if (!view.traces.has(wire.pcbTraceId)) continue
    const net = view.sources.get(wire.sourceTraceId)
    if (!net) continue
    offsets.set(wire.wireIndex, {
      net,
      offset: lengths.get(net) ?? 0,
      start: wire.longitudinalMinMm,
    })
    lengths.set(
      net,
      (lengths.get(net) ?? 0) + wire.longitudinalMaxMm - wire.longitudinalMinMm,
    )
  }
  return {
    lengths,
    along: routePositionLookup(offsets),
  }
}
