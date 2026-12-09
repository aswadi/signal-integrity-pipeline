import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { SourceConnectionGroup } from "./source-connection-group"

/** @internal Read pin ties from both Circuit JSON representations. */
export function sourcePinTies(
  db: CircuitJsonUtilObjects,
): SourceConnectionGroup[] {
  return [
    ...db.source_component
      .list()
      .flatMap((component) =>
        (component.internally_connected_source_port_ids ?? []).map((ids) => [
          ...ids,
        ]),
      ),
    ...db.source_component_internal_connection
      .list()
      .map((connection) => [...connection.source_port_ids]),
  ]
}
