import { findConnectedNetworks } from "circuit-json-to-connectivity-map"

/** Each vertex's representative under the specified connections. */
export type ConnectedGroups<VertexId> = ReadonlyMap<VertexId, VertexId>

/** Use the shared disjoint sets to give every group a representative. */
export function groupConnectedVertices<VertexId extends string>(
  connections: VertexId[][],
): ConnectedGroups<VertexId> {
  const networks = Object.values(
    findConnectedNetworks(connections),
  ) as VertexId[][]
  return new Map(
    networks.flatMap((members) =>
      members.map((id) => [id, members[0]] as const),
    ),
  )
}
