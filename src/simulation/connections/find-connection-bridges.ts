import type { Connection } from "./connection"
import type { ConnectionGraph } from "./connection-graph"
import { getOppositeVertexId } from "./get-opposite-vertex-id"

/** An unfinished depth-first visit and its lowest reachable discovery index. */
interface BridgeVisit<VertexId, Evidence> {
  vertexId: VertexId
  discoveryIndex: number
  lowIndex: number
  incident: Iterator<Connection<VertexId, Evidence>>
  parentConnection?: Connection<VertexId, Evidence>
}

/** The connections whose removal disconnects their endpoints in an undirected graph. */
export type ConnectionBridges<VertexId, Evidence> = ReadonlySet<
  Connection<VertexId, Evidence>
>

/** Find every bridge in one traversal, treating parallel connections as separate edges. */
export function findConnectionBridges<VertexId, Evidence>(
  graph: ConnectionGraph<VertexId, Evidence>,
): ConnectionBridges<VertexId, Evidence> {
  const discovery = new Map<VertexId, number>()
  const bridges = new Set<Connection<VertexId, Evidence>>()
  for (const [rootVertexId, incident] of graph) {
    if (discovery.has(rootVertexId)) continue
    discovery.set(rootVertexId, discovery.size)
    const rootIndex = discovery.size - 1
    const visits: BridgeVisit<VertexId, Evidence>[] = [
      {
        vertexId: rootVertexId,
        discoveryIndex: rootIndex,
        lowIndex: rootIndex,
        incident: incident.values(),
      },
    ]
    for (let visit = visits.at(-1); visit; visit = visits.at(-1)) {
      const { value: connection, done } = visit.incident.next()
      if (done) {
        visits.pop()
        const parent = visits.at(-1)
        if (!parent || !visit.parentConnection) continue
        if (visit.lowIndex > parent.discoveryIndex)
          bridges.add(visit.parentConnection)
        parent.lowIndex = Math.min(parent.lowIndex, visit.lowIndex)
        continue
      }
      if (connection === visit.parentConnection) continue
      const vertexId = getOppositeVertexId({
        connection,
        vertexId: visit.vertexId,
      })
      const discoveryIndex = discovery.get(vertexId)
      if (discoveryIndex !== undefined) {
        visit.lowIndex = Math.min(visit.lowIndex, discoveryIndex)
        continue
      }
      const nextIncident = graph.get(vertexId)
      if (!nextIncident) continue
      const nextIndex = discovery.size
      discovery.set(vertexId, nextIndex)
      visits.push({
        vertexId,
        discoveryIndex: nextIndex,
        lowIndex: nextIndex,
        incident: nextIncident.values(),
        parentConnection: connection,
      })
    }
  }
  return bridges
}
