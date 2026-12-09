import { cju } from "@tscircuit/circuit-json-util"
import type { Point } from "graphics-debug"
import type { SourcePortId } from "../ids"
import type { CircuitJson } from "../schema"

/** The physical position of a source port. */
export function routePortPoint({
  circuit,
  sourcePortId,
}: {
  circuit: CircuitJson
  sourcePortId: SourcePortId
}): Point | undefined {
  const port = cju([...circuit]).pcb_port.getWhere({
    source_port_id: sourcePortId,
  })
  if (!port) return undefined
  return { x: port.x, y: port.y }
}
