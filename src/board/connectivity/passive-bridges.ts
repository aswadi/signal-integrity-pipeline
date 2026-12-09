import { cju } from "@tscircuit/circuit-json-util"
import type { SourceComponentBase } from "circuit-json"
import type { SourcePortId } from "../ids"
import type { CircuitJson } from "../schema"
import { hasBuiltInPassiveModel } from "./has-built-in-passive-model"

/** The identifier of a source component in Circuit JSON. */
type SourceComponentId = SourceComponentBase["source_component_id"]

/** The two pins of a resistor, capacitor or inductor treated as wired together for a signal. */
export type PassiveBridge = [pinA: SourcePortId, pinB: SourcePortId]

/** Find two-terminal resistors, capacitors and inductors with neither pin excluded. */
export function passiveBridges({
  circuit,
  excluded,
}: {
  circuit: CircuitJson
  excluded: ReadonlySet<SourcePortId>
}): PassiveBridge[] {
  const db = cju([...circuit])
  const ports = new Map<SourceComponentId, SourcePortId[]>()
  for (const port of db.source_port.list()) {
    if (port.source_component_id === undefined) continue
    const pins = ports.get(port.source_component_id)
    if (!pins) {
      ports.set(port.source_component_id, [port.source_port_id])
      continue
    }
    pins.push(port.source_port_id)
  }
  const connections: PassiveBridge[] = []
  for (const component of db.source_component.list()) {
    if (!hasBuiltInPassiveModel(component)) continue
    const pins = ports.get(component.source_component_id)
    if (pins?.length === 2 && pins.every((pin) => !excluded.has(pin)))
      connections.push(pins as PassiveBridge)
  }
  return connections
}
