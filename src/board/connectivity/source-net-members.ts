import type { ConnectivityMap } from "circuit-json-to-connectivity-map"
import type { SourceNetId, SourcePortId } from "../ids"

/** Return the electrical net members, including the given ID even when isolated. */
export function sourceNetMembers({
  connectivity,
  memberId,
}: {
  connectivity: ConnectivityMap
  memberId: SourcePortId | SourceNetId
}): SourceNetMembers {
  const netId = connectivity.getNetConnectedToId(memberId)
  if (netId === undefined) return new Set([memberId])
  return new Set([memberId, ...connectivity.getIdsConnectedToNet(netId)])
}

/** Source port and net identifiers on one electrical net. */
export type SourceNetMembers = Set<SourcePortId | SourceNetId>
