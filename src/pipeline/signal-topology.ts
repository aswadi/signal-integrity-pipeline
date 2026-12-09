import type { ConnectivityMap } from "circuit-json-to-connectivity-map"
import type { PassiveBridge, SourceNetId, SourcePortId } from "../board"

/** The source grouping and the series connections permitted for the channel simulation's rails. */
export interface SignalTopology {
  connectivity: ConnectivityMap
  bridges: PassiveBridge[]
  rails: ReadonlySet<SourcePortId | SourceNetId>
}
