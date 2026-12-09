import type { Connection } from "./connection"
import type { ConnectionGraph } from "./connection-graph"
import { getOppositeVertexId } from "./get-opposite-vertex-id"

/** Ordered connections traversed between two vertices. */
type ConnectionPath<VertexId, Evidence> = Connection<VertexId, Evidence>[]

/** Find the shortest path in the selected connection graph. */
export function findConnectionPath<VertexId, Evidence>({
  graph,
  fromVertexId,
  toVertexId,
  omitted,
}: {
  graph: ConnectionGraph<VertexId, Evidence>
  fromVertexId: VertexId
  toVertexId: VertexId
  omitted?: Connection<VertexId, Evidence>
}): ConnectionPath<VertexId, Evidence> | undefined {
  const reached = new Map<VertexId, Connection<VertexId, Evidence> | null>([
    [fromVertexId, null],
  ])
  for (const vertexId of reached.keys()) {
    if (vertexId === toVertexId) return reconstructPath({ reached, toVertexId })
    for (const connection of graph.get(vertexId) ?? []) {
      if (connection === omitted) continue
      const nextVertexId = getOppositeVertexId({ connection, vertexId })
      if (!reached.has(nextVertexId)) reached.set(nextVertexId, connection)
    }
  }
}

/** Follow one predecessor per reached vertex back to the path's first contact. */
function reconstructPath<VertexId, Evidence>({
  reached,
  toVertexId,
}: {
  reached: ReadonlyMap<VertexId, Connection<VertexId, Evidence> | null>
  toVertexId: VertexId
}): ConnectionPath<VertexId, Evidence> {
  const path: ConnectionPath<VertexId, Evidence> = []
  let currentVertexId = toVertexId
  let connection = reached.get(currentVertexId)
  while (connection) {
    path.push(connection)
    currentVertexId = getOppositeVertexId({
      connection,
      vertexId: currentVertexId,
    })
    connection = reached.get(currentVertexId)
  }
  return path.reverse()
}
