import type { Connection } from "./connection"
import type { ConnectionGraph } from "./connection-graph"

/** Index connections at both vertices, including contacts that already share a vertex. */
export function buildConnectionGraph<VertexId, Evidence>(
  connections: readonly Connection<VertexId, Evidence>[],
): ConnectionGraph<VertexId, Evidence> {
  const graph = new Map<VertexId, Connection<VertexId, Evidence>[]>()
  for (const connection of connections) {
    const { fromVertexId, toVertexId } = connection
    const vertices = new Set([fromVertexId, toVertexId])
    for (const vertexId of vertices) {
      const incident = graph.get(vertexId)
      if (incident) incident.push(connection)
      else graph.set(vertexId, [connection])
    }
  }
  return graph
}
