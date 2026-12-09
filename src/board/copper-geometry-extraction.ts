import { cju } from "@tscircuit/circuit-json-util"
import { BaseSolver } from "@tscircuit/solver-utils"
import type { GraphicsObject } from "graphics-debug"
import { type Artifact, rootScope, snapshot } from "../kernel"
import type { Copper, Experiment } from "../model"
import {
  type CopperGeometryExtractionProgress,
  stepCopperGeometryExtraction,
} from "./copper-geometry-extraction-steps"
import { findPadContactWire } from "./copper-geometry-pad-contact"

import { drawCopperGeometry } from "./copper-geometry-visual"

import { type CircuitJson, cloneCircuitJson } from "./schema"

/** Require every input endpoint to contact modeled copper. */
function validateRequiredPorts({
  db,
  input,
  geometry,
}: {
  db: ReturnType<typeof cju>
  input: Experiment
  geometry: Copper
}): void {
  for (const sourcePortId of input.requiredSourcePortIds) {
    const pcbPort = db.pcb_port.getWhere({ source_port_id: sourcePortId })
    if (
      pcbPort?.layers.some((layer) =>
        findPadContactWire({
          geometry,
          layer,
          point: [pcbPort.x, pcbPort.y],
          pcbPortId: pcbPort.pcb_port_id,
        }),
      )
    )
      continue
    throw new Error(
      `required endpoint ${sourcePortId} has no physical wire or via contact`,
    )
  }
}

/** Check whether a planning input can be reused as an immutable input. */
function isDeeplyFrozen(input: unknown): boolean {
  if (input === null || typeof input !== "object") return true
  return Object.isFrozen(input) && Object.values(input).every(isDeeplyFrozen)
}

/** Read mutable caller inputs once without duplicating already frozen planning values. */
function captureInput(input: Experiment): Experiment {
  const captured = {
    ...input,
    requiredSourcePortIds: snapshot(input.requiredSourcePortIds),
  }
  if (!isDeeplyFrozen(input.circuitJson))
    captured.circuitJson = snapshot(
      input.circuitJson,
    ) as Experiment["circuitJson"]
  if (!isDeeplyFrozen(input.scope)) captured.scope = snapshot(input.scope)
  return Object.freeze(captured)
}

/** Extract one trace per step, then verify the required endpoint contacts. */
export class CopperGeometryExtractionSolver extends BaseSolver {
  override MAX_ITERATIONS = Infinity
  private steps?: Generator<CopperGeometryExtractionProgress, Copper>
  private circuit?: CircuitJson
  private output?: Experiment
  private artifacts: readonly Artifact[] = []
  private readonly input: Experiment

  /** Capture the board and its prepared copper scope. */
  constructor(input: Experiment) {
    super()
    if (!input.scope) throw new Error(`Experiment ${input.id} is missing scope`)
    this.input = captureInput(input)
  }

  /** Report trace extraction counts, then publish the extracted copper geometry. */
  override _step(): void {
    this.circuit ??= cloneCircuitJson(this.input.circuitJson)
    this.steps ??= stepCopperGeometryExtraction({
      circuit: this.circuit,
      copperScope: this.input.scope,
    })
    const step = this.steps.next()
    if (!step.done) {
      this.stats = { ...step.value, sections: 0 }
      return
    }
    this.publishCopperGeometry({ circuit: this.circuit, geometry: step.value })
  }

  /** Validate final geometry and publish the immutable stage artifacts. */
  private publishCopperGeometry({
    circuit,
    geometry,
  }: {
    circuit: CircuitJson
    geometry: Copper
  }): void {
    const db = cju([...circuit])
    validateRequiredPorts({ db, input: this.input, geometry })
    const { scope, artifactPrefix } = this.input
    const { maskThicknessMm, ...rawCopper } = geometry
    const copper = snapshot({ ...rawCopper, maskThicknessMm })
    const artifactScope = rootScope("board").child(artifactPrefix)
    this.artifacts = snapshot([
      artifactScope.json("copper-geometry-extraction.json", rawCopper),
      artifactScope.json("scope.json", scope),
    ])
    this.output = Object.freeze({ ...this.input, copper })
    this.stats = {
      ...this.stats,
      wires: geometry.wires.length,
      sections: geometry.sections.length,
    }
    this.solved = true
  }

  /** Completed immutable geometry. */
  override getOutput(): Experiment {
    if (!this.output)
      throw new Error("Copper geometry extraction is incomplete")
    return this.output
  }

  /** Files emitted by the copper extraction. */
  getArtifacts(): readonly Artifact[] {
    return this.artifacts
  }

  /** Draw the board and the extracted copper geometry. */
  override visualize(): GraphicsObject {
    return drawCopperGeometry({
      db: cju(cloneCircuitJson(this.input.circuitJson)),
      geometry: this.output?.copper,
      error: this.error || undefined,
    })
  }

  /** Original problem, independent of work state. */
  override getConstructorParams(): ConstructorParameters<
    typeof CopperGeometryExtractionSolver
  > {
    return [this.input]
  }
}
