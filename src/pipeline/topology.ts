import {
  ConnectivityMap,
  findConnectedNetworks,
} from "circuit-json-to-connectivity-map"
import {
  type CircuitJson,
  passiveBridges,
  type SourceNetId,
  type SourcePortId,
  sourceConnections,
} from "../board"
import type { SignalTopology } from "./signal-topology"

/** Extend the source nets through series passives for the channel simulation's rail set. */
export function signalTopology({
  circuit,
  rails,
}: {
  circuit: CircuitJson
  rails: ReadonlySet<SourcePortId | SourceNetId>
}): SignalTopology {
  const bridges = passiveBridges({ circuit, excluded: rails })
  const sourceConnectionGroups = sourceConnections(circuit)
  const connectivity = new ConnectivityMap(
    findConnectedNetworks([...sourceConnectionGroups, ...bridges]),
  )
  return { connectivity, bridges, rails }
}
