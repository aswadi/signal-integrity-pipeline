import type { PlanTrace } from "../../board"
import type { PlanTopology } from "./visual-topology"

/** Orient extra traces away from their connection to a receiver path. */
export function orderExtraTraces(topology: PlanTopology): readonly PlanTrace[] {
  const connectedSpiceNodeNames = new Set(
    topology.paths
      .flatMap(({ fromSourcePortId, toSourcePortId, pathSegments }) => [
        fromSourcePortId,
        toSourcePortId,
        ...pathSegments.flatMap((segment) => [
          segment.fromSourcePortId,
          segment.toSourcePortId,
        ]),
      ])
      .map(
        (sourcePortId) =>
          topology.spiceNodeNamesBySourceContactId[sourcePortId],
      )
      .filter((node) => node && node !== "0"),
  )
  const extras = topology.traces.filter(
    ({ isOnReceiverPath }) => !isOnReceiverPath,
  )
  const ordered: PlanTrace[] = []
  while (extras.length) {
    const attached = extras.findIndex(
      ({ fromSourcePortId, toSourcePortId }) =>
        connectedSpiceNodeNames.has(
          topology.spiceNodeNamesBySourceContactId[fromSourcePortId],
        ) ||
        connectedSpiceNodeNames.has(
          topology.spiceNodeNamesBySourceContactId[toSourcePortId],
        ),
    )
    const [trace] = extras.splice(Math.max(0, attached), 1)
    const { fromSourcePortId, toSourcePortId } = trace
    if (
      !connectedSpiceNodeNames.has(
        topology.spiceNodeNamesBySourceContactId[fromSourcePortId],
      ) &&
      connectedSpiceNodeNames.has(
        topology.spiceNodeNamesBySourceContactId[toSourcePortId],
      )
    )
      ordered.push({
        ...trace,
        fromSourcePortId: toSourcePortId,
        toSourcePortId: fromSourcePortId,
      })
    else ordered.push(trace)
    for (const sourcePortId of [fromSourcePortId, toSourcePortId]) {
      const node = topology.spiceNodeNamesBySourceContactId[sourcePortId]
      if (node && node !== "0") connectedSpiceNodeNames.add(node)
    }
  }
  return ordered
}
