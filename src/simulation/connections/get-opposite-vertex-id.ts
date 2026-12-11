import type { Connection } from "./connection"

/** Read the other vertex of an incident connection. */
export function getOppositeVertexId<VertexId, Evidence>({
  connection,
  vertexId,
}: {
  connection: Connection<VertexId, Evidence>
  vertexId: VertexId
}): VertexId {
  if (connection.fromVertexId === vertexId) return connection.toVertexId
  return connection.fromVertexId
}
