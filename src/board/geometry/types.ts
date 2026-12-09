// Port selectors, receiver trace paths and routed copper shapes shared by channel planning and the routed stages.
import type {
  PcbTraceRoutePointVia,
  PcbTraceRoutePointWire,
  SourceTrace,
} from "circuit-json"
import type { Modeling } from "../../model"
import type { SourcePortId } from "../ids"

export type {
  PcbTrace,
  PcbTraceRoutePoint as RoutePoint,
  SourcePort,
} from "circuit-json"

/** A source port selected by its record id or component and port names. */
export type PortSelector = NonNullable<Modeling["channelReference"]>
export interface LaneModeling {
  port: string
  from: PortSelector
  to: PortSelector
  sourceTraceId?: SourceTrace["source_trace_id"]
}
/** A trace route point on a wire or via. */
export type RoutedPoint = PcbTraceRoutePointWire | PcbTraceRoutePointVia

/** Copper outlines in mm. */
export type CopperPoint = [number, number]
/** The copper outline ring followed by any cutout rings. */
export type CopperPolygon = CopperPoint[][]
