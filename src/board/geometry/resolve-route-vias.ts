import type { CircuitJson } from "../schema"
import { resolveTraceRoute } from "./ports"
import type { PcbTrace, RoutedPoint } from "./types"

/** Native pcbPath keeps via dimensions on the associated physical record. */
export function resolveRouteVias({
  circuit,
  trace,
}: {
  circuit: CircuitJson
  trace: PcbTrace
}): RoutedPoint[] {
  return resolveTraceRoute({ circuit, trace }).route
}
