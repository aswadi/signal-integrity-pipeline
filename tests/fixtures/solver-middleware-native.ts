import { readFileSync } from "node:fs"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"
import {
  createSolverMiddleware,
  type SolverMiddlewareOptions,
} from "../../src/adapters/solver-middleware"
import type { SolverRequest } from "../../src/solver"

/** The test runs the real middleware and native adapter against a gated executable. */
interface NativeMiddlewareFixture {
  url: string
  started: (name: string) => Promise<number>
  release: (name: string) => Promise<void>
  close: () => Promise<void>
  observed: Map<string, ReturnType<typeof Promise.withResolvers<void>>>
}

/** Install a deterministic ngspice stand-in that records launches before waiting on a file. */
export async function nativeMiddlewareFixture(
  options: SolverMiddlewareOptions,
): Promise<NativeMiddlewareFixture> {
  const root = await mkdtemp(join(tmpdir(), "solver-middleware-native-"))
  const releaseAll = join(root, "release-all")
  await writeFile(
    join(root, "ngspice"),
    `#!/usr/bin/env node
import { setTimeout as sleep } from "node:timers/promises"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
const root = ${JSON.stringify(root)}
const name = readFileSync("simulation.cir", "utf8").split("\\n")[0]
writeFileSync(join(root, name + ".pid"), String(process.pid))
while (!existsSync(join(root, name + ".release")) && !existsSync(${JSON.stringify(releaseAll)}))
  await sleep(5)
writeFileSync("waveform.raw", "raw")
`,
    { mode: 0o755 },
  )
  const path = process.env.PATH
  process.env.PATH = [root, path].join(delimiter)
  const observed = new Map<
    string,
    ReturnType<typeof Promise.withResolvers<void>>
  >()
  const middleware = createSolverMiddleware(options)
  const server = createServer((request, response) => {
    const name = request.headers["x-test-solver"]
    if (typeof name === "string")
      request.once("end", () => observed.get(name)?.resolve())
    middleware(request, response, () => response.end())
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    observed,
    started: async (name) => {
      const file = join(root, `${name}.pid`)
      const deadline = performance.now() + 2500
      while (performance.now() < deadline) {
        let pid: string | undefined
        try {
          pid = readFileSync(file, "utf8")
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
        }
        if (pid) return Number(pid)
        await sleep(5)
      }
      throw new Error(`Timed out waiting for ngspice to start ${name}`)
    },
    release: (name) => writeFile(join(root, `${name}.release`), ""),
    close: async () => {
      await writeFile(releaseAll, "")
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
      if (path === undefined) delete process.env.PATH
      else process.env.PATH = path
      await rm(root, { recursive: true, force: true })
    },
  }
}

/** Use the exact deck request shape sent by the normal browser adapter. */
export function nativeMiddlewareRequest(name: string): SolverRequest {
  return {
    solver: "ngspice",
    files: { "simulation.cir": `${name}\n.tran 1e-11 4e-8\n.end` },
    args: ["-n", "-b", "-r", "waveform.raw", "simulation.cir"],
    outputFiles: ["waveform.raw"],
  }
}

/** Track when the server has consumed the full body before aborting the client. */
export function postNativeMiddleware({
  fixture,
  name,
  signal,
}: {
  fixture: NativeMiddlewareFixture
  name: string
  signal?: AbortSignal
}): Promise<Response> {
  fixture.observed.set(name, Promise.withResolvers<void>())
  return fetch(`${fixture.url}/api/run-solver`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Test-Solver": name },
    body: JSON.stringify(nativeMiddlewareRequest(name)),
    signal,
  })
}
