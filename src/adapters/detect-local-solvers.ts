import { execFile } from "node:child_process"
import { constants } from "node:fs"
import { access } from "node:fs/promises"
import { delimiter, join } from "node:path"
import { promisify } from "node:util"
import type { LocalSolvers } from "./local-solvers"

const exec = promisify(execFile)

/** Leave at most two seconds for the executable version probe. */
const VERSION_TIMEOUT_MS = 2000

/** A version banner must fit in 64 KiB of output. */
const MAX_VERSION_BYTES = 65536

/** Find the first executable named ngspice on PATH. */
async function findNgspice(): Promise<string | undefined> {
  for (const directory of (process.env.PATH ?? "").split(delimiter)) {
    if (!directory) continue
    const executable = join(directory, "ngspice")
    try {
      await access(executable, constants.X_OK)
      return executable
    } catch {}
  }
}

/** Remove the whitespace and asterisks framing the version banner. */
function trimVersionBanner(line: string): string {
  let start = 0
  let end = line.length
  while (start < end && (line[start] === "*" || line[start].trim() === ""))
    start++
  while (end > start && (line[end - 1] === "*" || line[end - 1].trim() === ""))
    end--
  return line.slice(start, end)
}

/** Read the first ngspice version line from LF or CRLF probe output. */
function ngspiceVersion(output: string): string {
  const banner = output
    .replaceAll("\r\n", "\n")
    .split("\n")
    .find((line) => line.toLowerCase().includes("ngspice-"))
  if (banner === undefined) return "version unavailable"
  return trimVersionBanner(banner)
}

/** Probe the fixed ngspice executable on the server's PATH. */
export async function detectLocalSolvers(): Promise<LocalSolvers> {
  const executable = await findNgspice()
  if (!executable) return { ngspice: { available: false } }
  let output: string
  try {
    const probe = await exec(executable, ["--version"], {
      timeout: VERSION_TIMEOUT_MS,
      maxBuffer: MAX_VERSION_BYTES,
      env: { ...process.env, OMP_NUM_THREADS: "1" },
    })
    output = `${probe.stdout}${probe.stderr}`
  } catch (error) {
    const probe = error as {
      stdout?: string
      stderr?: string
    }
    output = `${probe.stdout ?? ""}${probe.stderr ?? ""}`
  }
  const version = ngspiceVersion(output)
  return { ngspice: { available: true, version } }
}
