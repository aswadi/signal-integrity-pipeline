import type { SourcePortId } from "../../board"
import { findConnectionPath } from "./find-connection-path"
import { getIdealGroupId } from "./get-ideal-group-id"
import type { ReceiverGraphs } from "./receiver-graphs"
import type { ChannelSegment } from "./validate-channel-bridge"

/** Ordered path contacts, independent from the routed traces a deck will extract. */
type ReceiverPath = ChannelSegment[]

/** Prefer a physical path; allow ideal connections to complete a partial route. */
export function findReceiverPath({
  graphs,
  fromSourcePortId,
  toSourcePortId,
  allowUnroutedTraces,
}: {
  graphs: ReceiverGraphs
  fromSourcePortId: SourcePortId
  toSourcePortId: SourcePortId
  allowUnroutedTraces: boolean
}): ReceiverPath | undefined {
  const physical = findConnectionPath({
    graph: graphs.physical,
    fromVertexId: fromSourcePortId,
    toVertexId: toSourcePortId,
  })
  if (physical) return physical.map(({ evidence }) => evidence)
  if (!allowUnroutedTraces) return
  return findConnectionPath({
    graph: graphs.ideal,
    fromVertexId: getIdealGroupId({
      groups: graphs.groups,
      sourcePortId: fromSourcePortId,
    }),
    toVertexId: getIdealGroupId({
      groups: graphs.groups,
      sourcePortId: toSourcePortId,
    }),
  })?.map(({ evidence }) => evidence)
}
