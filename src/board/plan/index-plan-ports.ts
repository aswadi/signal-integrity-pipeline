import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { Point } from "graphics-debug"
import type { SourcePortId } from "../ids"

/** Pad, via and through-pad contacts use the same board coordinates. */
/** @internal */
export interface PlanPort extends Point {
  sourcePortId: SourcePortId
  label: string
}

/** Placed ports indexed by their source-port IDs.
 * @internal
 */
export type PlanPorts = ReadonlyMap<SourcePortId, PlanPort>

/** Index placed signal ports and prefer a stable human-readable pin name. */
/** @internal */
export function indexPlanPorts(db: CircuitJsonUtilObjects): PlanPorts {
  const ports = new Map<SourcePortId, PlanPort>()
  const sources = new Map(
    db.source_port.list().map((port) => [port.source_port_id, port]),
  )
  const components = new Map(
    db.source_component
      .list()
      .map((component) => [component.source_component_id, component.name]),
  )
  for (const { source_port_id: sourcePortId, x, y } of db.pcb_port.list()) {
    if (ports.has(sourcePortId)) continue
    const source = sources.get(sourcePortId)
    let label = sourcePortId
    if (source) {
      const component = components.get(source.source_component_id || "")
      if (component) label = `${component}.${source.name}`
    }
    ports.set(sourcePortId, { sourcePortId, label, x, y })
  }
  return ports
}
