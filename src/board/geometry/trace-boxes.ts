import { Box } from "@flatten-js/core"
import type { LayerRef, PcbTrace } from "circuit-json"
import type { PcbTraceId } from "../ids"
import { type CopperBox, copperBox } from "./copper-box"
import type { RoutedPoint } from "./types"

/** Bounding boxes associated with one PCB trace record. */
type TraceBoxes = [pcbTraceId: PcbTraceId, boxes: CopperBox[]]

/** A tapered wire can reach either of its specified edge widths. */
function wireRadius(point: RoutedPoint): number {
  if (point.route_type === "via") return 0
  const widths = [point.width, point.end_width]
  return Math.max(...widths.filter((width) => width !== undefined)) / 2
}

/** Bound a wire by the widest radius at its endpoints and its approach and exit layers. */
function segmentBox({
  start,
  end,
  boardLayers,
}: {
  start: RoutedPoint
  end: RoutedPoint
  boardLayers: readonly LayerRef[]
}): CopperBox {
  const radius = Math.max(wireRadius(start), wireRadius(end))
  const xy = new Box(
    Math.min(start.x, end.x) - radius,
    Math.min(start.y, end.y) - radius,
    Math.max(start.x, end.x) + radius,
    Math.max(start.y, end.y) + radius,
  )
  const occupiedLayers: LayerRef[] = []
  if (end.route_type === "via") {
    occupiedLayers.push(end.from_layer)
  } else {
    occupiedLayers.push(end.layer)
    if (start.route_type === "via") occupiedLayers.push(start.to_layer)
    else occupiedLayers.push(start.layer)
  }
  return copperBox({ xy, occupiedLayers, boardLayers })
}

/** Bound wire segments. Through-pad primitives are outside the routed solver’s geometry. */
export function traceBoxes({
  trace,
  boardLayers,
}: {
  trace: PcbTrace
  boardLayers: readonly LayerRef[]
}): TraceBoxes {
  const boxes = trace.route.slice(1).flatMap((end, index) => {
    const start = trace.route[index]
    if (start.route_type === "through_pad" || end.route_type === "through_pad")
      return []
    return [segmentBox({ start, end, boardLayers })]
  })
  return [trace.pcb_trace_id, boxes]
}
