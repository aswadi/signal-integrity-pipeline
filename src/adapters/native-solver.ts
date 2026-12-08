import { type ExecFileException, execFile } from "node:child_process"
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { promisify } from "node:util"
import {
  DEFAULT_MAX_CONCURRENT_RUNS,
  type RunSolver,
  type Solver,
  type SolverRequest,
  type SolverResult,
} from "../solver"
import { fail } from "./diagnostics"
import { contained, relativeFile } from "./paths"
import { solverQueue } from "./solver-queue"

export interface NativeSolverOptions {
  tools?: Partial<Record<Solver, string>>
  /** Give this adapter a separate queue with the specified number of slots. */
  maxConcurrentRuns?: number
}
const exec = promisify(execFile)

/**
 * Executes only requests passed by the caller; never installs or downloads tools.
 * Lifecycle: validate -> mkdtemp -> write -> spawn -> collect, with rm in `finally`.
 * Cleanup runs on every path (finally). Collects only requested outputFiles, each contained in the workdir.
 */
export function createNativeSolver({
  tools,
  maxConcurrentRuns,
}: NativeSolverOptions = {}): RunSolver {
  const queue = solverQueue({ maxConcurrentRuns })
  return Object.assign(
    (request: SolverRequest, signal?: AbortSignal) =>
      queue(() => runNativeRequest({ request, tools, signal }), signal),
    { maxConcurrentRuns: maxConcurrentRuns ?? DEFAULT_MAX_CONCURRENT_RUNS },
  )
}

/** Execute one request in an isolated directory after admission by an adapter. */
export async function runNativeRequest({
  request,
  tools = {},
  signal,
}: Pick<NativeSolverOptions, "tools"> & {
  request: SolverRequest
  signal?: AbortSignal
}): Promise<SolverResult> {
  if (request.solver !== "ngspice") fail("native_solver", "Unknown solver")
  for (const path of [...Object.keys(request.files), ...request.outputFiles])
    relativeFile(path)
  const directory = await mkdtemp(join(tmpdir(), "pcb-spice-"))
  try {
    for (const [path, body] of Object.entries(request.files)) {
      const target = join(directory, path)
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, body, { signal })
    }
    signal?.throwIfAborted()
    const pending = exec(tools.ngspice ?? "ngspice", request.args, {
      cwd: directory,
      maxBuffer: Infinity,
      signal,
      killSignal: "SIGKILL",
      env: {
        ...process.env,
        OMP_NUM_THREADS: "1",
        SPICE_ASCIIRAWFILE: "1",
      },
    })
    // execFile can reject on abort before the process has exited.
    const closed = new Promise<void>((resolve) =>
      pending.child.once("close", resolve),
    )
    let run: Pick<SolverResult, "stdout" | "stderr">
    try {
      run = await pending
    } catch (error) {
      signal?.throwIfAborted()
      const detail = error as ExecFileException
      const logs = `\n${detail.stdout ?? ""}\n${detail.stderr ?? ""}`
      fail("native_solver", `${request.solver}: ${detail.message}${logs}`)
    } finally {
      await closed
    }
    signal?.throwIfAborted()
    const files: Record<string, string> = Object.create(null)
    const root = await realpath(directory)
    for (const path of request.outputFiles) {
      try {
        files[path] = await readFile(
          contained({ root, path: await realpath(join(directory, path)) }),
          { encoding: "utf8", signal },
        )
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
        // The pipeline validates required outputs and solver diagnostics.
      }
    }
    return { ...run, files }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
