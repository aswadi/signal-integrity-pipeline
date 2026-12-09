import { availableParallelism } from "node:os"
import {
  DEFAULT_MAX_CONCURRENT_RUNS,
  validateMaxConcurrentRuns,
} from "../solver"

/** Submit a process or version probe to a bounded queue. */
type SolverQueue = <T>(
  run: () => Promise<T>,
  signal?: AbortSignal,
) => Promise<T>

/** Start waiting work in submission order as each process releases its slot. */
function createSolverQueue(limit: number): SolverQueue {
  let active = 0
  const waiting: (() => void)[] = []
  return async (run, signal) => {
    signal?.throwIfAborted()
    if (active < limit) active++
    else
      await new Promise<void>((resolve, reject) => {
        /** Transfer an active slot and stop listening for queued cancellation. */
        const start = (): void => {
          signal?.removeEventListener("abort", cancel)
          resolve()
        }
        /** Withdraw the request while its slot is still waiting in the queue. */
        const cancel = (): void => {
          waiting.splice(waiting.indexOf(start), 1)
          reject(signal?.reason)
        }
        waiting.push(start)
        signal?.addEventListener("abort", cancel, { once: true })
      })
    try {
      signal?.throwIfAborted()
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
