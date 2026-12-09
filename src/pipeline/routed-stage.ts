import { BaseSolver } from "@tscircuit/solver-utils"
import type { GraphicsObject } from "graphics-debug"
import type { Artifact, Produced } from "../kernel"
import { validateMaxConcurrentRuns } from "../solver"

/** A solver that produces one channel simulation’s output and artifacts. */
type ItemSolver<I, O> = BaseSolver & {
  abort?(): void
  getConstructorParams(): ConstructorParameters<ItemClass<I, O>>
} & (
    | { getOutput(): Produced<O>; getArtifacts?: undefined }
    | { getOutput(): O; getArtifacts(): readonly Artifact[] }
  )
/** Build item solvers and release resources shared across the stage. */
interface ItemFactory<I, O> {
  create(input: I): ItemSolver<I, O>
  clear(): void
}

/** The constructor and optional stage-scoped factory for a single-channel solver. */
type ItemClass<I, O> = {
  new (input: I): ItemSolver<I, O>
  createStageItemFactory?: () => ItemFactory<I, O>
}

/** A flat stage constructor with its domain solver already bound. */
type RoutedStageClass<I, O> = new (
  inputs: readonly I[],
) => RoutedStageSolver<I, O>

/** Ordered stage work and the algorithm that processes each item. */
interface RoutedStageInput<I, O> {
  inputs: readonly I[]
  solverClass: ItemClass<I, O>
  maxConcurrentRuns?: number
}

/** Ordered inputs used to reconstruct a stage whose solver class is bound. */
type RoutedStageConstructorParams<I> = [readonly I[]]

/** The completed channel outputs and their artifacts. */
export type RoutedStageOutput<O> = Produced<readonly O[]>

/** A flat stage processes planned channel simulations and publishes them in order. */
export class RoutedStageSolver<I, O> extends BaseSolver {
  override MAX_ITERATIONS = Infinity
  private current?: ItemSolver<I, O>
  private readonly outputs: Produced<O>[] = []
  private output?: RoutedStageOutput<O>
  private readonly completedStats: Record<string, number> = {}
  private readonly inputs: readonly I[]
  private readonly solverClass: ItemClass<I, O>
  private readonly maxConcurrentRuns: number
  private itemFactory?: ItemFactory<I, O>
  /** The stage definition owns the algorithm; downloads contain only its ordered input values. */
  constructor({
    inputs,
    solverClass,
    maxConcurrentRuns = 1,
  }: RoutedStageInput<I, O>) {
    super()
    this.inputs = inputs
    this.solverClass = solverClass
    this.maxConcurrentRuns = validateMaxConcurrentRuns(maxConcurrentRuns)
    this.itemFactory = solverClass.createStageItemFactory?.()
    if (inputs.length) this.current = this.createItem(inputs[0])
  }
  /** Use the domain name in debugger breadcrumbs, without creating nested pipeline rows. */
  override getSolverName(): string {
    return this.solverClass.name
  }
  /** Only the transient algorithm requires asynchronous stepping. */
  override assertCanStepSynchronously(): void {
    if (this.inputs.length === 0) return
    if (
      this.solverClass.prototype._stepAsync !== BaseSolver.prototype._stepAsync
    ) {
      super.assertCanStepSynchronously()
    }
  }
  /** Construct the supplied solver with its stage resources when available. */
  private createItem(input: I): ItemSolver<I, O> {
    return this.itemFactory?.create(input) ?? new this.solverClass(input)
  }
  /** Release shared resources and outputs already published or discarded. */
  private releaseItems(): void {
    this.itemFactory?.clear()
    this.itemFactory = undefined
    this.outputs.length = 0
  }
  /** Start the next ordered item or publish the completed stage. */
  private prepare(): ItemSolver<I, O> | undefined {
    if (this.outputs.length === this.inputs.length) {
      this.output = {
        value: Object.freeze(this.outputs.map((output) => output.value)),
        artifacts: this.outputs.flatMap((output) => output.artifacts),
      }
      this.stats = {
        ...this.stats,
        channelSimulations: this.inputs.length,
        completedChannelSimulations: this.outputs.length,
      }
      this.releaseItems()
      this.progress = 1
      this.solved = true
      return
    }
    this.current ??= this.createItem(this.inputs[this.outputs.length])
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
      channelSimulations: this.inputs.length,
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
        (this.outputs.length + current.progress) / this.inputs.length
      return
    }
    if (current.getArtifacts)
      this.outputs.push({
        value: current.getOutput(),
        artifacts: current.getArtifacts(),
      })
    else this.outputs.push(current.getOutput())
    if (this.outputs.length === this.inputs.length) {
      this.prepare()
      return
    }
    this.progress = this.outputs.length / this.inputs.length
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
    if (
      this.solverClass.prototype._stepAsync === BaseSolver.prototype._stepAsync
    ) {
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
        ...this.inputs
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
  override getOutput(): RoutedStageOutput<O> {
    if (!this.output) throw new Error(`${this.getSolverName()} is incomplete`)
    return this.output
  }
  /** Retain each original domain input for constructor downloads and focused diagnostics. */
  override getConstructorParams(): RoutedStageConstructorParams<I> {
    return [this.inputs]
  }
  /** Retain the last channel simulation's drawing when its stage completes, or a blank drawing when no channel simulations were planned. */
  override visualize(): GraphicsObject {
    return this.current?.visualize() ?? { coordinateSystem: "cartesian" }
  }
}

/** Bind a domain algorithm once in the static stage tuple, with no runtime stage creation. */
export function routedStage<I, O>(
  solverClass: ItemClass<I, O>,
): RoutedStageClass<I, O> {
  return class extends RoutedStageSolver<I, O> {
    /** One immutable input per planned channel simulation; the stage owns its ordered work queue. */
    constructor(inputs: readonly I[]) {
      super({ inputs, solverClass })
    }
  }
}
