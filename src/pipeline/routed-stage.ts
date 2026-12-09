import type { Experiment } from "../model"
import { RoutedStageSolver } from "./routed-stage-solver"
import type { ItemFactory, ItemSolver } from "./stage-item"
import type { StageReplay } from "./stage-replay"

/** A compile-only algorithm and its optional shared resources. */
type ItemClass = {
  new (experiment: Experiment): ItemSolver
  createStageItemFactory?: () => ItemFactory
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
