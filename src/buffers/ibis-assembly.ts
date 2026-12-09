import { type ArtifactScope, type Produced, sha256 } from "../kernel"
import type { AssemblyEntry, CompiledIbisComponent } from "./types"

/** One experiment's assembly evidence. Artifact: native-ibis-assembly.json under `experiment` (experiments/<id>). */
export function ibisAssembly({
  models,
  experiment,
}: {
  models: readonly CompiledIbisComponent[]
  experiment: ArtifactScope
}): Produced<AssemblyEntry[]> {
  const assembly: AssemblyEntry[] = models.map((model) => ({
    simulationIbisModelId: model.pipelineId,
    definition: model.input.definition,
    run: model.input.run,
    spicePinMapping: model.spicePinMapping,
    sourceSha256: model.sourceSha256,
    spiceSha256: sha256(model.source),
    sourceEvidence: model.sourceEvidence,
    metadata: model.metadata,
    warnings: model.warnings,
  }))
  return {
    value: assembly,
    artifacts: [experiment.json("native-ibis-assembly.json", assembly)],
  }
}
