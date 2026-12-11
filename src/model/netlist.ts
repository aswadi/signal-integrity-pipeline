import type { IbisConversionMetadata } from "@tscircuit/ibis-to-spice"
import type { SimulationIbisModel, SourceNet, SourcePort } from "circuit-json"
import type { Probe } from "./probe"

/** Electrical nodes, ideal elements, compiled IBIS buffers and probes for an experiment. */
export interface Netlist {
  readonly probes: readonly Probe[]
  readonly nodeMap: Readonly<
    Record<SourcePort["source_port_id"] | SourceNet["source_net_id"], string>
  >
  readonly groundSourcePortId: SourcePort["source_port_id"]
  readonly electricalLines: readonly string[]
  readonly models: readonly {
    readonly name: string
    readonly source: string
    readonly spicePinMapping: Readonly<Record<string, string>>
    readonly metadata: IbisConversionMetadata
    readonly warnings: readonly string[]
    readonly sourceEvidence: {
      readonly simulationIbisModelId: SimulationIbisModel["simulation_ibis_model_id"]
      readonly ibisModelAsset: SimulationIbisModel["ibis_model_asset"]
      readonly resolvedFrom: "provided"
      readonly ibsFile: string
      readonly sourceSha256: string
      readonly rawSourceFile: string
      readonly rawSourceSha256: string
    }
  }[]
}
