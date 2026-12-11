/** Cap default concurrent runs to limit solver CPU and memory use. */
export const DEFAULT_MAX_CONCURRENT_RUNS = 4

/** Reject invalid limits before a stage or process queue can start work. */
export function validateMaxConcurrentRuns(limit: number): number {
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("maxConcurrentRuns must be a positive safe integer")
  return limit
}
