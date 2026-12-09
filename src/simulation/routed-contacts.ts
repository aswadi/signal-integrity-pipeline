import type { CircuitJsonUtilObjects } from "@tscircuit/circuit-json-util"
import type { SourcePortId } from "../board"
import type { RequiredContacts } from "./connections/required-contacts"
import { fail } from "./diagnostics"
import type { PipelineIbisModel } from "./types"

/** Every required contact needs its modeled passive terminal or one scoped IBIS run state. */
export function validateRoutedContacts({
  db,
  experimentName,
  requiredContactsBySourcePortId,
  scopedModels,
  runStateSourcePortIds,
  passiveModelSourcePortIds,
}: {
  db: CircuitJsonUtilObjects
  experimentName: string
  requiredContactsBySourcePortId: RequiredContacts
  scopedModels: readonly PipelineIbisModel[]
  runStateSourcePortIds: ReadonlySet<SourcePortId>
  passiveModelSourcePortIds: ReadonlySet<SourcePortId>
}): void {
  const modelsByPort = new Map<SourcePortId, number>()
  for (const model of scopedModels) {
    for (const sourcePortId of Object.values(
      model.ibis_pin_name_to_source_port_id,
    ))
      modelsByPort.set(sourcePortId, (modelsByPort.get(sourcePortId) ?? 0) + 1)
  }
  for (const [sourcePortId, label] of requiredContactsBySourcePortId) {
    const bindingCount = modelsByPort.get(sourcePortId) ?? 0
    if (bindingCount === 1 && runStateSourcePortIds.has(sourcePortId)) continue
    if (bindingCount === 0 && passiveModelSourcePortIds.has(sourcePortId))
      continue
    const sourcePort = db.source_port.get(sourcePortId)
    const component = db.source_component.getWhere({
      source_component_id: sourcePort?.source_component_id,
    })
    const requirement =
      "requires exactly one modeled physical pin and an explicit run state"
    let componentDetail = ""
    if (bindingCount === 0 && component)
      componentDetail = `; ${component.name} has no selected deck model for this contact`
    fail(
      "channel_model",
      `${experimentName} ${label}: endpoint ${sourcePortId} ${requirement}${componentDetail}`,
    )
  }
}
