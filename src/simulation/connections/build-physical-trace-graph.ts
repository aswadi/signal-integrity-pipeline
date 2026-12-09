import type { SourcePortId } from "../../board"
import type { Contact } from "../../model"
import { connectTraces } from "../trace-connections"
import { buildConnectionGraph } from "./build-connection-graph"
import type { ConnectionGraph } from "./connection-graph"

/** Index trace contacts by source port. */
export function buildPhysicalTraceGraph(
  traceContacts: readonly Contact[],
): ConnectionGraph<SourcePortId, Contact> {
  return buildConnectionGraph(
    connectTraces({
      traceContacts,
      getVertexId: (sourcePortId) => sourcePortId,
    }),
  )
}
