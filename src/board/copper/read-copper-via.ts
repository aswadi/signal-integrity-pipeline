import type { PcbVia } from "circuit-json"
import type { CopperVia } from "../copper-geometry-types"

/** Convert physical via records, including standalone vias, to geometry. */
export function readCopperVia(via: PcbVia): CopperVia {
  return {
    pcbViaId: via.pcb_via_id,
    pcbTraceId: via.pcb_trace_id,
    sourceTraceId: via.source_trace_id,
    sourceNetId: via.source_net_id,
    point: [via.x, via.y],
    layers: via.layers,
    outerDiameterMm: via.outer_diameter,
    holeDiameterMm: via.hole_diameter,
  }
}
