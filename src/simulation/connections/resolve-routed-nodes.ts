import { type CircuitJsonUtilObjects, cju } from "@tscircuit/circuit-json-util"
import { type SourceTraceId, selectPort } from "../../board"
import type { Channel, Contact } from "../../model"
import { fail } from "../diagnostics"
import { buildReceiverGraphs } from "../receiver-paths"
import type { CircuitNodes } from "../types"
import type { CircuitNodesInput } from "./circuit-nodes-input"
import { numberCircuitNodes } from "./number-circuit-nodes"
import { validateRoutedNodes } from "./validate-routed-nodes"

/** Extract physical contacts from the traces in receiver paths. */
function extractTraceContacts({
  db,
  receiverPaths,
}: {
  db: CircuitJsonUtilObjects
  receiverPaths: readonly Channel[]
}): Contact[] {
  const contactsBySourceTraceId = new Map<SourceTraceId, Contact>()
  for (const { sourceTraceId, sourceTraceIds } of receiverPaths) {
    for (const pathSourceTraceId of sourceTraceIds ?? [sourceTraceId]) {
      if (contactsBySourceTraceId.has(pathSourceTraceId)) continue
      const ports =
        db.source_trace.get(pathSourceTraceId)?.connected_source_port_ids
      if (ports?.length !== 2)
        return fail(
          "channel_net",
          `${pathSourceTraceId}: expected two physical trace endpoints`,
        )
      const [fromSourcePortId, toSourcePortId] = ports
      contactsBySourceTraceId.set(pathSourceTraceId, {
        sourceTraceId: pathSourceTraceId,
        fromSourcePortId,
        toSourcePortId,
      })
    }
  }
  return [...contactsBySourceTraceId.values()]
}

/** Trace contacts and SPICE nodes shared by validation. */
interface ResolvedRoutedNodes {
  nodes: CircuitNodes
  traceContacts: readonly Contact[]
}

/** Resolve trace contacts once for node numbering and terminal validation. */
export function resolveRoutedNodes({
  circuit,
  receiverPaths,
  traceContacts: explicitTraceContacts,
  modeling,
}: CircuitNodesInput): ResolvedRoutedNodes {
  const db = cju([...circuit])
  const traceContacts =
    explicitTraceContacts || extractTraceContacts({ db, receiverPaths })
  const channels = db.simulation_pcb_driver_receiver_channel.list()
  const groundSourcePortId = selectPort({
    circuit,
    selector: modeling.channelReference,
  }).source_port_id
  const graphs = buildReceiverGraphs({
    db,
    circuit,
    traceContacts,
    channels,
    groundSourcePortId,
    modeling,
  })
  const nodes = numberCircuitNodes({ db, graphs, groundSourcePortId })
  validateRoutedNodes({
    traceContacts,
    receiverPaths,
    graphs,
    channels,
    node: nodes.node,
    hasImplicitTraceContacts: explicitTraceContacts === undefined,
  })
  return { nodes, traceContacts }
}
