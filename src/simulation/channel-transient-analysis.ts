import { BaseSolver } from "@tscircuit/solver-utils"
import type { GraphicsObject } from "graphics-debug"
import type { SourcePortId } from "../board"
import { type Artifact, rootScope, sha256, snapshot } from "../kernel"
import type { Capture, Deck, Experiment } from "../model"
import { type SpiceProbeRow, spiceProbeRows } from "../observation"
import { invoke, type SolverContext, type SolverRequest } from "../solver"
import { fail } from "./diagnostics"

import {
  type ReceiverThreshold,
  receiverThreshold,
  routeWaveformDrawing,
} from "./waveform-visual"

/** Driver-port key in the serialized route evidence. */
interface DeckRouteEvidence {
  from: SourcePortId
}

/** A solver request with the routed transient's single raw waveform output. */
type RoutedSolverRequest = SolverRequest & { outputFiles: ["waveform.raw"] }

/** Native batch writes complete ASCII raw vectors for the declarative transient deck. */
export function routedRequest(
  compiled: Pick<Deck, "deck">,
): RoutedSolverRequest {
  return {
    solver: "ngspice",
    files: { "simulation.cir": compiled.deck },
    args: ["-n", "-b", "-r", "waveform.raw", "simulation.cir"],
    outputFiles: ["waveform.raw"],
  }
}

/** One async step invokes ngspice once and admits only complete real probe waveforms. */
export class ChannelTransientAnalysisSolver extends BaseSolver {
  override MAX_ITERATIONS = Infinity
  private output?: Experiment
  private artifacts: readonly Artifact[] = []
  private readonly experiment: Experiment
  private readonly context: SolverContext
  private readonly compiled: Deck
  private threshold?: ReceiverThreshold | null
  private running = false
  private readonly controller = new AbortController()
  /** Execution is an injected capability, separate from the immutable deck input. */
  constructor({
    experiment,
    context,
  }: {
    experiment: Experiment
    context: SolverContext
  }) {
    super()
    if (!experiment.deck)
      throw new Error(`Experiment ${experiment.id} is missing deck`)
    this.experiment = experiment
    this.compiled = experiment.deck
    this.context = context
  }
  /** Cancel a transient whose result will no longer be used. */
  abort(): void {
    this.controller.abort()
  }
  /** Await the engine, then validate diagnostics and full coverage before publishing samples. */
  override async _stepAsync(): Promise<void> {
    const { compiled } = this
    const started = performance.now()
    this.context.progress(
      `Simulate ${compiled.name} (${compiled.probes.length} probes)`,
    )
    const scope = rootScope("simulation").child(this.experiment.artifactPrefix)
    this.running = true
    try {
      const solverScope = scope.child("solver").handTo("solver")
      this.stats = { invocations: 1, samples: 0, probes: 0 }
      const execution = await invoke({
        context: this.context,
        scope: solverScope,
        request: routedRequest(compiled),
        signal: this.controller.signal,
      })
      const run = execution.value
      const logs = `${run.stdout}\n${run.stderr}`
      const diagnostic = logs.split("\n").find(hasSolverDiagnostic)
      if (diagnostic)
        fail("native_solver", `${compiled.name}: ${diagnostic.trim()}`, {
          artifacts: run.logPaths,
        })
      const raw = run.outputs["waveform.raw"]
      const rows = spiceProbeRows({ text: raw, probes: compiled.probes })
      validateCoverage({ compiled, rows })
      const capture = completedCapture({ compiled, rows })
      const artifact = scope.json("capture.json", {
        ...capture,
        waveformSha256: sha256(raw),
      })
      this.artifacts = Object.freeze([...execution.artifacts, artifact])
      this.output = Object.freeze({ ...this.experiment, capture })
      this.stats = {
        invocations: 1,
        samples: rows.length,
        probes: capture.probes.length,
        elapsedMs: performance.now() - started,
      }
      this.solved = true
    } finally {
      this.running = false
    }
  }
  /** Complete engine samples remain candidate evidence, without convergence qualification. */
  override getOutput(): Experiment {
    if (!this.output) throw new Error("Route transient is incomplete")
    return this.output
  }
  /** Solver inputs, raw output, logs and admitted capture files. */
  getArtifacts(): readonly Artifact[] {
    return this.artifacts
  }
  /** The runtime capability must be supplied again when constructing a new solver. */
  override getConstructorParams(): ConstructorParameters<
    typeof ChannelTransientAnalysisSolver
  > {
    return [{ experiment: this.experiment, context: this.context }]
  }
  /** Probe marks on the board and their waveforms beside it; the axes stay empty until ngspice returns samples. */
  override visualize(): GraphicsObject {
    const { compiled, experiment } = this
    if (this.threshold === undefined && experiment.netlist)
      this.threshold =
        receiverThreshold({
          ibisSources: experiment.ibisSources,
          models: experiment.netlist.models,
          receivers: new Set(
            experiment.receiverPaths.map(
              ({ toSourcePortId }) => toSourcePortId,
            ),
          ),
        }) ?? null
    let board: Experiment | undefined
    if (experiment.circuitJson.length) board = experiment
    const routes = compiled.evidence.routes as DeckRouteEvidence[] | undefined
    const probes = compiled.probes.map((probe) => ({
      name: probe.name,
      sourcePortId: probe.signalSourceId,
      near:
        routes?.some((route) => route.from === probe.signalSourceId) === true,
    }))
    let error: string | undefined
    if (this.failed) error = this.error ?? "Transient failed"
    return routeWaveformDrawing({
      board,
      probes,
      capture: this.output?.capture,
      durationSeconds: compiled.durationSeconds,
      threshold: this.threshold ?? undefined,
      running: this.running,
      error,
    })
  }
}

/** Allow a relative tolerance for rounded ngspice timestamps at the deck boundaries. */
const TRANSIENT_TIME_TOLERANCE = 1e-8

/** Require samples covering the declared transient either side of timestamp rounding. */
function validateCoverage({
  compiled,
  rows,
}: {
  compiled: Deck
  rows: SpiceProbeRow[]
}): void {
  const toleranceSeconds = compiled.durationSeconds * TRANSIENT_TIME_TOLERANCE
  const firstTimeSeconds = rows[0][0]
  if (
    firstTimeSeconds < 0 ||
    firstTimeSeconds > Math.max(compiled.stepSeconds, toleranceSeconds)
  ) {
    fail(
      "simulation_start",
      `${compiled.name}: solver output omits the beginning of the transient`,
    )
  }
  const lastTimeSeconds = rows[rows.length - 1][0]
  if (Math.abs(lastTimeSeconds - compiled.durationSeconds) > toleranceSeconds) {
    fail(
      "simulation_duration",
      `${compiled.name}: solver did not complete the declared duration`,
    )
  }
}

/** Capture the adaptive timestamps and voltage column corresponding to each declared probe. */
function completedCapture({
  compiled,
  rows,
}: {
  compiled: Deck
  rows: SpiceProbeRow[]
}): Capture {
  return snapshot<Capture>({
    kind: "completed",
    qualification: "candidate-unqualified",
    timestampsSeconds: rows.map((row) => row[0]),
    probes: compiled.probes.map((probe, i) => ({
      name: probe.name,
      sourcePortId: probe.signalSourceId,
      voltageLevels: rows.map((row) => row[i + 1]),
    })),
  })
}

const solverDiagnostics = ["error", "fatal", "aborted", "timestep too small"]

/** Detect a fatal diagnostic at ASCII word boundaries in ngspice's output. */
function hasSolverDiagnostic(line: string): boolean {
  for (let start = 0; start < line.length; start++) {
    if (isWordCharacter(line[start - 1])) continue
    for (const diagnostic of solverDiagnostics) {
      const end = start + diagnostic.length
      if (
        line.slice(start, end).toLowerCase() === diagnostic &&
        !isWordCharacter(line[end])
      )
        return true
    }
  }
  return false
}

/** Recognize the letters, digits and underscore used in diagnostic word boundaries. */
function isWordCharacter(character?: string): boolean {
  if (character === undefined) return false
  return (
    character === "_" ||
    (character >= "a" && character <= "z") ||
    (character >= "A" && character <= "Z") ||
    (character >= "0" && character <= "9")
  )
}
