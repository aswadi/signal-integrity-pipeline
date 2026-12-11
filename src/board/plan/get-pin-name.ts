import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { SourcePortId } from "../ids"

/** Name a pin from its source records, including pins without a PCB pad.
 * @internal
 */
export function getPinName({
  sourcePortId,
  db,
}: {
  sourcePortId: SourcePortId
  db: CircuitJsonUtilObjects
}): string {
  const pin = db.source_port.get(sourcePortId)
  if (!pin) return "unknown pin"
  const part = db.source_component.get(pin.source_component_id || "")
  let pinLabel = pin.name
  const number = pinLabel.slice("pin".length)
  if (
    pinLabel.startsWith("pin") &&
    number &&
    [...number].every((digit) => "0123456789".includes(digit))
  )
    pinLabel = number
  const name = `pin ${pinLabel}`
  if (part?.name) return `${part.name} ${name}`
  return name
}
