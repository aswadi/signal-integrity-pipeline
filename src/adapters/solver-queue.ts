import { availableParallelism } from "node:os"
import {
  DEFAULT_MAX_CONCURRENT_RUNS,
  validateMaxConcurrentRuns,
} from "../solver"

/** Submit a process or version probe to a bounded queue. */
type SolverQueue = <T>(run: () => Promise<T>) => Promise<T>

/** Start waiting work in submission order as each process releases its slot. */
function createSolverQueue(limit: number): SolverQueue {
  let active = 0
  const waiting: (() => void)[] = []
  return async (run) => {
    if (active < limit) active++
    else await new Promise<void>((resolve) => waiting.push(resolve))
    try {
      return await run()
    } finally {
      const next = waiting.shift()
      if (next) next()
      else active--
    }
  }
}

const defaultLimit = Math.max(
  1,
  Math.min(DEFAULT_MAX_CONCURRENT_RUNS, availableParallelism() - 1),
)
const sharedQueue = createSolverQueue(defaultLimit)

/** Built-in execution shares the default budget. Injected runners can have their own admission. */
export function solverQueue({
  maxConcurrentRuns,
  shared = true,
}: {
  maxConcurrentRuns?: number
  shared?: boolean
}): SolverQueue {
  if (shared && maxConcurrentRuns === undefined) return sharedQueue
  return createSolverQueue(
    validateMaxConcurrentRuns(maxConcurrentRuns ?? defaultLimit),
  )
}
