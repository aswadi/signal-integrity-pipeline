import { cju } from "@tscircuit/circuit-json-util"
import { getTraceMembers } from "./connectivity/get-trace-members"
import type { SourceConnectionGroup } from "./connectivity/source-connection-group"
import { sourcePinTies } from "./connectivity/source-pin-ties"
import type { CircuitJson } from "./schema"

export {
  type ConnectivityMap,
  getSourcePortConnectivityMapFromCircuitJson,
} from "circuit-json-to-connectivity-map"

/** Collect explicit source traces and component pin ties. */
export function sourceConnections(
  circuit: CircuitJson,
): SourceConnectionGroup[] {
  const db = cju([...circuit])
  return [...db.source_trace.list().map(getTraceMembers), ...sourcePinTies(db)]
}
