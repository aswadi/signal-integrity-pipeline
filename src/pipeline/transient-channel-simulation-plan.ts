import { BaseSolver } from "@tscircuit/solver-utils"
import type { GraphicsObject } from "graphics-debug"
import { renderPlanDrawing } from "../board"
import { hashIbisSource } from "../buffers"
import { type Artifact, Diagnostic, rootScope, snapshot } from "../kernel"
import type { Board, Experiment } from "../model"

import { captureBoard } from "./plan/capture-board"
import {
  type ValidatedBoard,
  type ValidatedChannelSimulation,
  validatePlanningBoard,
} from "./plan/input"
import { buildPlanVisualScene, type FailedPlanAttempt } from "./plan/visual"
import { resolveReceiverTracePaths } from "./resolve-receiver-paths"
import { compareNames } from "./signal-names"
import { prepareChannelSimulation } from "./signals"

/** Planning starts with the base route mesh resolution. */
const BASE_REFINEMENT = 1

/** Lower a validated declaration into one routed experiment. */
function buildExperiment({
  input,
  nearbyGapMm,
  validatedChannelSimulation,
}: {
  input: Board
  nearbyGapMm: number
  validatedChannelSimulation: ValidatedChannelSimulation
}): Experiment {
  const { channelSimulation, simulationPcbTransientChannelSimulationId } =
    validatedChannelSimulation
  const prepared = prepareChannelSimulation({
    boardCircuitJson: input.circuitJson,
    sources: input.ibisSources,
    ...validatedChannelSimulation,
    nearbyGapMm,
    captureDrivers: input.captureDrivers,
    disabledAggressorPorts: input.disabledAggressorPorts,
  })
  const artifactPrefix = `channelSimulations/${simulationPcbTransientChannelSimulationId}`
  const circuitJson = snapshot(prepared.circuit)
  const { copperScope, traceContacts, ...modeling } = prepared.settings
  const requiredSourcePortIds = Object.freeze([
    ...new Set(
      traceContacts.flatMap(({ fromSourcePortId, toSourcePortId }) => [
        fromSourcePortId,
        toSourcePortId,
      ]),
    ),
  ])
  const receiverPaths = snapshot(
    resolveReceiverTracePaths({ prepared, traceContacts }),
  )
  return Object.freeze({
    id: simulationPcbTransientChannelSimulationId,
    name: channelSimulation.name ?? simulationPcbTransientChannelSimulationId,
    circuitJson,
    scope: snapshot(copperScope),
    requiredSourcePortIds,
    receiverPaths,
    traceContacts: snapshot(traceContacts),
    modeling: snapshot(modeling),
    controls: snapshot(prepared.controls),
    timing: Object.freeze({
      fastestEdgeSeconds: prepared.fastestEdgeSeconds,
      refinement: BASE_REFINEMENT,
    }),
    warnings: snapshot(prepared.warnings || []),
    artifactPrefix,
    ibisSwitchingCoefficientTolerance: input.ibisSwitchingCoefficientTolerance,
    ibisSources: input.ibisSources,
    materials: input.materials,
  })
}

/** Record the planned simulations and their exact IBIS source hashes. */
function experimentManifest({
  experiments,
  ibisSources,
}: {
  experiments: readonly Experiment[]
  ibisSources: Board["ibisSources"]
}): Artifact {
  const channelSimulations = experiments.map(({ id, name, warnings }) => ({
    simulationPcbTransientChannelSimulationId: id,
    name,
    warnings,
  }))
  const assetPaths = Object.keys(ibisSources).sort((a, b) =>
    compareNames({ a, b }),
  )
  const models = Object.fromEntries(
    assetPaths.map((assetPath) => [
      assetPath,
      hashIbisSource({ sources: ibisSources, path: assetPath }),
    ]),
  )
  return Object.freeze(
    rootScope("pipeline").json("transient-channel-simulation-plan.json", {
      channelSimulations,
      models,
    }),
  )
}

/** The plan solver performs exactly one channel simulation's lowering per step. */
export class TransientChannelSimulationPlanSolver extends BaseSolver {
  override MAX_ITERATIONS = Infinity
  private readonly input: Board
  private validatedBoard?: ValidatedBoard
  private readonly experiments: Experiment[] = []
  private totalChannelPcbTraceCount = 0
  private output?: Board
  private artifacts: readonly Artifact[] = []
  private failedAttempt?: FailedPlanAttempt
  /** Capture a single board and model version for the whole planning run. */
  constructor(input: Board) {
    super()
    this.input = captureBoard(input)
  }
  /** Prepare the next channel simulation and finalize once all plans are ready. */
  override _step(): void {
    try {
      this.validatedBoard ??= validatePlanningBoard(this.input)
    } catch (error) {
      this.failedAttempt = { error }
      throw error
    }
    const { channelSimulations, nearbyGapMm } = this.validatedBoard
    const validatedChannelSimulation =
      channelSimulations[this.experiments.length]
    if (validatedChannelSimulation) {
      try {
        const plan = buildExperiment({
          input: this.input,
          nearbyGapMm,
          validatedChannelSimulation,
        })
        this.experiments.push(plan)
        this.totalChannelPcbTraceCount += plan.scope.channelPcbTraceIds.length
      } catch (error) {
        this.failedAttempt = {
          channelSimulation: validatedChannelSimulation.channelSimulation,
          error,
        }
        throw error
      }
    }
    const channelSimulationCount = this.experiments.length
    this.stats = {
      channelSimulationCount,
      totalChannelPcbTraceCount: this.totalChannelPcbTraceCount,
    }
    if (channelSimulationCount !== channelSimulations.length) return
    try {
      const experiments = Object.freeze([...this.experiments])
      this.artifacts = Object.freeze([
        experimentManifest({
          experiments,
          ibisSources: this.input.ibisSources,
        }),
      ])
      this.output = Object.freeze({ ...this.input, experiments })
    } catch (error) {
      this.failedAttempt = { error }
      throw error
    }
    this.solved = true
  }
  /** No partially planned channel simulation list escapes. */
  override getOutput(): Board {
    if (!this.output)
      throw new Error("Transient channel simulation plan is incomplete")
    return this.output
  }
  /** The manifest is emitted once for the whole board. */
  getArtifacts(): readonly Artifact[] {
    return this.artifacts
  }
  /** The input captured at construction. */
  override getConstructorParams(): ConstructorParameters<
    typeof TransientChannelSimulationPlanSolver
  > {
    return [
      Object.freeze({
        ...this.input,
        circuitJson: structuredClone(this.input.circuitJson),
      }),
    ]
  }
  /** Inspect the most recent attempted channel simulation and its board. */
  override visualize(): GraphicsObject {
    const error = this.failedAttempt?.error
    let circuitJson = this.input.circuitJson
    if (error instanceof Diagnostic && error.code === "circuit_schema")
      circuitJson = []
    return renderPlanDrawing(
      buildPlanVisualScene({
        circuitJson,
        plan: this.experiments.at(-1),
        failed: this.failedAttempt,
        error: this.error || null,
        solved: this.solved,
      }),
    )
  }
}
