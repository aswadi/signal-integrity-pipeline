import type { Modeling } from "../../model"
import type { PassiveSourceComponent } from "./passive-source-component"

type PassiveSelection = NonNullable<Modeling["passiveComponents"]>[number]

/** Match the same explicit passive selection during contact validation and deck generation. */
export function passiveSelectionComponents({
  components,
  selection,
}: {
  components: readonly PassiveSourceComponent[]
  selection: PassiveSelection
}): PassiveSourceComponent[] {
  return components.filter((component) => {
    if (selection.sourceComponentId)
      return component.source_component_id === selection.sourceComponentId
    return component.name === selection.component
  })
}
