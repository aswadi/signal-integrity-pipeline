import { BaseSolver } from "@tscircuit/solver-utils"
import type { GraphicsObject } from "graphics-debug"
import type { Artifact } from "../kernel"
import type { Experiment } from "../model"
import { ChannelTransientAnalysisSolver } from "../simulation"
import { type SolverContext, validateMaxConcurrentRuns } from "../solver"

/** A solver that enriches one experiment and emits its own files. */
type ItemSolver = BaseSolver & {
  getOutput(): Experiment
  getArtifacts(): readonly Artifact[]
  abort?(): void
}

/** Construct item solvers with resources shared across a stage. */
interface ItemFactory {
  create(experiment: Experiment): ItemSolver
  clear(): void
}

/** A compile-only algorithm and its optional shared resources. */
type ItemClass = {
  new (experiment: Experiment): ItemSolver
  createStageItemFactory?: () => ItemFactory
}

/** Data and the injected capability needed to replay a routed stage. */
interface StageReplay {
  experiments: readonly Experiment[]
  context?: SolverContext
}

/** A flat stage processes planned channel simulations and publishes them in order. */
export class RoutedStageSolver extends BaseSolver {
  override MAX_ITERATIONS = Infinity
  private current?: ItemSolver
  private readonly outputs: Experiment[] = []
  private output?: readonly Experiment[]
  private pendingArtifacts: Artifact[] = []
  private artifacts: readonly Artifact[] = []
  private readonly completedStats: Record<string, number> = {}
  private readonly replay: StageReplay
  private readonly solverName: string
  private readonly create: (experiment: Experiment) => ItemSolver
  private readonly asynchronous: boolean
  private readonly maxConcurrentRuns: number
  private itemFactory?: ItemFactory

  /** Bind an experiment solver and retain the inputs used by the debugger. */
  constructor({
    replay,
    solverName,
    create,
    itemFactory,
    asynchronous = false,
    maxConcurrentRuns = 1,
  }: {
    replay: StageReplay
    solverName: string
    create: (experiment: Experiment) => ItemSolver
    itemFactory?: ItemFactory
    asynchronous?: boolean
    maxConcurrentRuns?: number
  }) {
    super()
    this.replay = replay
    this.solverName = solverName
    this.create = create
    this.asynchronous = asynchronous
    this.maxConcurrentRuns = validateMaxConcurrentRuns(maxConcurrentRuns)
    this.itemFactory = itemFactory
    if (this.replay.experiments.length)
      this.current = this.createItem(this.replay.experiments[0])
  }
  /** Use the experiment solver name in debugger breadcrumbs. */
  override getSolverName(): string {
    return this.solverName
  }
  /** Only a nonempty transient stage requires asynchronous stepping. */
  override assertCanStepSynchronously(): void {
    if (this.replay.experiments.length && this.asynchronous)
      super.assertCanStepSynchronously()
  }
  /** Construct the solver with shared field resources when available. */
  private createItem(input: Experiment): ItemSolver {
    return this.itemFactory?.create(input) ?? this.create(input)
  }
  /** Release shared resources and outputs already published or discarded. */
  private releaseItems(): void {
    this.itemFactory?.clear()
    this.itemFactory = undefined
    this.outputs.length = 0
    this.pendingArtifacts = []
  }
  /** Start the next ordered item or publish the completed stage. */
  private prepare(): ItemSolver | undefined {
    if (this.outputs.length === this.replay.experiments.length) {
      this.output = Object.freeze([...this.outputs])
      this.artifacts = Object.freeze(this.pendingArtifacts)
      this.stats = {
        ...this.stats,
        channelSimulations: this.replay.experiments.length,
        completedChannelSimulations: this.outputs.length,
      }
      this.releaseItems()
      this.progress = 1
      this.solved = true
      return
    }
    this.current ??= this.createItem(
      this.replay.experiments[this.outputs.length],
    )
    return this.current
  }
  /** Include the current channel simulation in stage stats even when its step throws. */
  private recordStats(): void {
    const current = this.current!
    const stats = { ...current.stats }
    for (const [name, stat] of Object.entries(current.stats)) {
      if (typeof stat !== "number") continue
      const completed = this.completedStats[name] ?? 0
      if (name.startsWith("maximum")) {
        stats[name] = Math.max(completed, stat)
        continue
      }
      stats[name] = completed + stat
    }
    this.stats = {
      ...stats,
      channelSimulations: this.replay.experiments.length,
      completedChannelSimulations: this.outputs.length + Number(current.solved),
    }
    if (current.solved) Object.assign(this.completedStats, stats)
  }
  /** Record only completed domain outputs; failures never expose a partial stage result. */
  private finish(): void {
    const current = this.current!
    if (current.failed)
      throw new Error(current.error ?? `${this.getSolverName()} failed`)
    if (!current.solved) {
      this.progress =
        (this.outputs.length + current.progress) /
        this.replay.experiments.length
      return
    }
    this.outputs.push(current.getOutput())
    for (const artifact of current.getArtifacts())
      this.pendingArtifacts.push(artifact)
    if (this.outputs.length === this.replay.experiments.length) {
      this.prepare()
      return
    }
    this.progress = this.outputs.length / this.replay.experiments.length
  }
  /** Preserve synchronous compile-only stepping through all five non-native stages. */
  override _step(): void {
    if (this.current?.solved) this.current = undefined
    try {
      const current = this.prepare()
      if (!current) return
      try {
        current.step()
      } finally {
        this.recordStats()
      }
      this.finish()
    } catch (error) {
      this.releaseItems()
      throw error
    }
  }
  /** Run a bounded batch and record its results up to the first failure in planning order. */
  override async _stepAsync(): Promise<void> {
    if (!this.asynchronous) {
      this._step()
      return
    }
    if (this.current?.solved) this.current = undefined
    try {
      const current = this.prepare()
      if (!current) return
      const start = this.outputs.length
      const items = [
        current,
        ...this.replay.experiments
          .slice(start + 1, start + this.maxConcurrentRuns)
          .map((input) => this.createItem(input)),
      ]
      const results = items.map(
        async (item): Promise<PromiseSettledResult<void>> => {
          try {
            if (items.length === 1) await item.stepAsync()
            else await item.solveAsync()
            return { status: "fulfilled", value: undefined }
          } catch (reason) {
            return { status: "rejected", reason }
          }
        },
      )
      for (const [index, pending] of results.entries()) {
        const result = await pending
        this.current = items[index]
        this.recordStats()
        try {
          if (result.status === "rejected") throw result.reason
          this.finish()
        } catch (error) {
          for (const later of items.slice(index + 1)) {
            const invocations = later.stats.invocations
            if (typeof invocations === "number")
              this.stats.invocations =
                Number(this.stats.invocations ?? 0) + invocations
            if (!later.solved && !later.failed) later.abort?.()
          }
          throw error
        }
      }
    } catch (error) {
      this.releaseItems()
      throw error
    }
  }
  /** The immutable stage boundary is an array in planning order. */
  override getOutput(): readonly Experiment[] {
    if (!this.output) throw new Error(`${this.getSolverName()} is incomplete`)
    return this.output
  }
  /** Collect this stage's artifacts after every experiment succeeds. */
  getArtifacts(): readonly Artifact[] {
    return this.artifacts
  }
  /** Retain the experiments and any runtime capability for debugger replay. */
  override getConstructorParams(): [StageReplay] {
    return [this.replay]
  }
  /** Retain the last channel simulation's drawing when its stage completes, or a blank drawing when no channel simulations were planned. */
  override visualize(): GraphicsObject {
    return this.current?.visualize() ?? { coordinateSystem: "cartesian" }
  }
}

/** A stage constructor bound to a specific experiment solver. */
type RoutedStageClass = new (replay: StageReplay) => RoutedStageSolver

/** Bind a compile-only algorithm to a static debugger stage. */
export function routedStage(solverClass: ItemClass): RoutedStageClass {
  return class extends RoutedStageSolver {
    /** Step through the experiments in declaration order. */
    constructor(replay: StageReplay) {
      super({
        replay,
        solverName: solverClass.name,
        create: (experiment) => new solverClass(experiment),
        itemFactory: solverClass.createStageItemFactory?.(),
      })
    }
  }
}

/** Bind the runtime capability and its batch limit to the transient stage. */
export class RoutedTransientStage extends RoutedStageSolver {
  /** Keep the engine separate from the domain experiments. */
  constructor(replay: StageReplay) {
    const { context, experiments } = replay
    if (!context && experiments.length)
      throw new Error("Channel transient analysis requires a solver context")
    super({
      replay,
      solverName: ChannelTransientAnalysisSolver.name,
      create: (experiment) =>
        new ChannelTransientAnalysisSolver({ experiment, context: context! }),
      asynchronous: true,
      maxConcurrentRuns:
        context?.maxConcurrentRuns ?? context?.runSolver.maxConcurrentRuns,
    })
  }
}
