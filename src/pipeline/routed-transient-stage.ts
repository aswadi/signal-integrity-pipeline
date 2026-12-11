import { ChannelTransientAnalysisSolver } from "../simulation"
import { RoutedStageSolver } from "./routed-stage-solver"
import type { StageReplay } from "./stage-replay"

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
