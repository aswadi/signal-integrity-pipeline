import type { CircuitJson } from "circuit-json"

/** Copy a stage board for Circuit JSON libraries that require writable records. */
export function cloneCircuitJson(
  circuitJson: readonly CircuitJson[number][],
): CircuitJson {
  return structuredClone([...circuitJson]) as CircuitJson
}
