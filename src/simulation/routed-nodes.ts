import type { CircuitNodesInput } from "./connections/circuit-nodes-input"
import { resolveRoutedNodes } from "./connections/resolve-routed-nodes"
import type { CircuitNodes } from "./types"

/** Resolve one SPICE node per ideal group. */
export function circuitNodes(input: CircuitNodesInput): CircuitNodes {
  return resolveRoutedNodes(input).nodes
}
