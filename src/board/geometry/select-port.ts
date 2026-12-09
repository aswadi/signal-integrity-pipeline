import { cju } from "@tscircuit/circuit-json-util"
import { fail } from "../diagnostics"
import type { CircuitJson } from "../schema"
import type { PortSelector, SourcePort } from "./types"

/**
 * Finds exactly one source port by id or by component name plus pin, failing 'pin_mapping' when it is
 * missing or ambiguous.
 */
export function selectPort({
  circuit,
  selector,
}: {
  circuit: CircuitJson
  selector: PortSelector | undefined
}): SourcePort {
  if (!selector)
    fail("pin_mapping", "Explicit physical source port selector required")
  const db = cju([...circuit])
  if (selector.sourcePortId) {
    const ports = db.source_port.list({ source_port_id: selector.sourcePortId })
    if (ports.length !== 1) {
      fail(
        "pin_mapping",
        `${selector.sourcePortId}: expected one source port, got ${ports.length}`,
      )
    }
    return ports[0]
  }
  const components = db.source_component.list({ name: selector.component })
  if (components.length !== 1) {
    const advice = "use sourcePortId in repeated scopes"
    fail(
      "pin_mapping",
      `${selector.component}: expected one source component, got ${components.length}; ${advice}`,
    )
  }
  const component = components[0]
  const ports = db.source_port.list().filter((port) => {
    if (port.source_component_id !== component.source_component_id) return false
    const pinName = `pin${port.pin_number}`
    return (
      port.port_hints?.includes(selector.port ?? "") ||
      port.name === selector.port ||
      pinName === selector.port
    )
  })
  if (ports.length !== 1) {
    fail(
      "pin_mapping",
      `${selector.component}.${selector.port}: expected one source port, got ${ports.length}`,
    )
  }
  return ports[0]
}
