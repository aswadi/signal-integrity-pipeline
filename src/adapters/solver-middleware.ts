import { readFile } from "node:fs/promises"
import type { IncomingMessage, ServerResponse } from "node:http"
import { join } from "node:path"
import { z } from "zod"
import type { RunSolver, SolverRequest } from "../solver"
import { detectLocalSolvers } from "./detect-local-solvers"
import { streamLocalBoard } from "./local-board"
import type { LocalSolvers } from "./local-solvers"
import { relativeFile } from "./relative-file"
import { runNativeRequest } from "./run-native-request"
import { solverQueue } from "./solver-queue"

const requestSchema = z
  .object({
    solver: z.literal("ngspice"),
    files: z.record(z.string()),
    args: z.array(z.string()),
    outputFiles: z.array(z.string()),
  })
  .strict()

/** Configuration for the local solver routes and their injectable adapters. */
export interface SolverMiddlewareOptions {
  runSolver?: RunSolver
  /** Give this middleware a separate queue for simulations and version probes. */
  maxConcurrentRuns?: number
  detectSolvers?: () => Promise<LocalSolvers>
  modelDirectory?: string
  boardFile?: string
  localBoardFile?: string
}

/** The middleware signature required by the Vite request chain. */
type Middleware = (
  request: IncomingMessage,
  response: ServerResponse,
  next: () => void,
) => void

type SolverMiddlewareContext = Omit<
  Required<SolverMiddlewareOptions>,
  "detectSolvers" | "localBoardFile" | "maxConcurrentRuns"
> & {
  localBoardFile?: string
  solvers: () => Promise<LocalSolvers>
}

type HttpError = Error & {
  status?: number
}

/** Test for a single ASCII digit. */
function isDigit(character: string): boolean {
  return character >= "0" && character <= "9"
}

const END_OF_DIRECTIVE = ""

/** ASCII letters, digits and underscore can extend a directive name. */
function isDirectiveWordCharacter(
  character: string = END_OF_DIRECTIVE,
): boolean {
  return (
    (character >= "A" && character <= "Z") ||
    (character >= "a" && character <= "z") ||
    isDigit(character) ||
    character === "_"
  )
}

/** Recognize external directives at the start of a deck line, after optional indentation. */
function hasExternalDirective(deck: string): boolean {
  const directives = [
    "control",
    "include",
    "inc",
    "lib",
    "sp",
    "hdl",
    "osdi",
    "pre_osdi",
  ]
  let atLineStart = true
  for (let index = 0; index < deck.length; index++) {
    const character = deck[index]
    if (
      character === "\n" ||
      character === "\r" ||
      character === "\u2028" ||
      character === "\u2029"
    ) {
      atLineStart = true
      continue
    }
    if (!atLineStart || character.trim() === "") continue
    atLineStart = false
    if (character !== ".") continue
    const start = index + 1
    for (const directive of directives) {
      const end = start + directive.length
      if (
        deck.slice(start, end).toLowerCase() === directive &&
        !isDirectiveWordCharacter(deck[end])
      )
        return true
    }
  }
  return false
}

/** Admit the pipeline's fixed batch arguments and contained file references, never arbitrary CLI flags. */
function solverRequest(body: unknown): SolverRequest {
  const request = requestSchema.parse(body)
  const inputPaths = Object.keys(request.files)
  for (const path of [...inputPaths, ...request.outputFiles]) relativeFile(path)
  if (
    JSON.stringify(request.args) !==
      '["-n","-b","-r","waveform.raw","simulation.cir"]' ||
    JSON.stringify(request.outputFiles) !== '["waveform.raw"]' ||
    JSON.stringify(inputPaths) !== '["simulation.cir"]'
  )
    throw new Error("Expected a self-contained routed ngspice batch request")
  // The routed compiler emits an inlined .save/.tran deck. Control scripts can
  // invoke shells, change cwd or load external modules, so they are never IO.
  if (hasExternalDirective(request.files["simulation.cir"]))
    throw new Error(
      "External ngspice files, modules and control scripts are disabled",
    )

  return request
}

/** Parse a complete JSON request body. An interrupted transfer rejects before deck admission. */
async function readRequestBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk)
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"))
  } catch {
    throw new Error("Expected JSON request")
  }
}

/** Keep local responses out of browser caches. */
function writeJsonResponse({
  response,
  status,
  body,
}: {
  response: ServerResponse
  status: number
  body: unknown
}): void {
  if (response.destroyed) return
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  })
  response.end(JSON.stringify(body))
}

/** Return a readable JSON error to the browser adapter. */
function writeErrorResponse({
  response,
  status,
  message,
}: {
  response: ServerResponse
  status: number
  message: string
}): void {
  writeJsonResponse({ response, status, body: { error: message } })
}

const boardAsset = "ddr3-board.json"

const modelAssets = [
  "sn74lvc1g04.ibs",
  "sn65hvd72.ibs",
  "sprm552c.ibs",
  "W631GG6MB-12.ibs",
]

/** Send only explicitly allowed local assets. */
async function writeLocalAssetResponse({
  response,
  name,
  context: { boardFile, modelDirectory },
}: {
  response: ServerResponse
  name: string
  context: SolverMiddlewareContext
}): Promise<void> {
  let file: string | undefined
  if (name === boardAsset) file = boardFile
  if (modelAssets.includes(name)) file = join(modelDirectory, name)
  if (!file) {
    let missingAsset = name
    if (name === boardAsset) missingAsset = "SI_DDR3_BOARD (unset)"
    return writeErrorResponse({
      response,
      status: 404,
      message: `missing local asset: ${missingAsset}`,
    })
  }
  try {
    writeJsonResponse({
      response,
      status: 200,
      body: { text: await readFile(file, "utf8") },
    })
  } catch {
    writeErrorResponse({
      response,
      status: 404,
      message: `missing local asset: ${file}`,
    })
  }
}

/** Read and validate the deck before reserving a solver slot. */
async function runSolverRequest({
  request,
  response,
  context: { runSolver },
}: {
  request: IncomingMessage
  response: ServerResponse
  context: SolverMiddlewareContext
}): Promise<void> {
  if (request.headers["content-type"]?.split(";")[0] !== "application/json")
    return writeErrorResponse({
      response,
      status: 415,
      message: "Expected application/json",
    })
  const input = solverRequest(await readRequestBody(request))
  if (response.destroyed) return
  const controller = new AbortController()
  const disconnect = controller.abort.bind(controller)
  response.once("close", disconnect)
  try {
    const result = await runSolver(input, controller.signal)
    writeJsonResponse({ response, status: 200, body: result })
  } catch (error) {
    const failure = error as HttpError
    writeErrorResponse({
      response,
      status: failure.status ?? 502,
      message: failure.message,
    })
  } finally {
    response.off("close", disconnect)
  }
}

const MISSING_HOST = ""

const DDR3_BOARD_ROUTE = "/api/local-boards/ddr3"

/** Require the IPv4 loopback literal followed by a nonempty decimal port. */
function isLoopbackHost(host: string = MISSING_HOST): boolean {
  const prefix = "127.0.0.1:"
  if (!host.startsWith(prefix) || host.length === prefix.length) return false
  for (let index = prefix.length; index < host.length; index++) {
    if (!isDigit(host[index])) return false
  }
  return true
}

/** Dispatch local API requests after the same-origin check. */
async function routeHttpRequest({
  request,
  response,
  path,
  context,
}: {
  request: IncomingMessage
  response: ServerResponse
  path: string
  context: SolverMiddlewareContext
}): Promise<void> {
  if (
    !isLoopbackHost(request.headers.host) ||
    (path === DDR3_BOARD_ROUTE &&
      request.socket.remoteAddress !== "127.0.0.1") ||
    (request.headers.origin &&
      request.headers.origin !== `http://${request.headers.host}`)
  )
    return writeErrorResponse({
      response,
      status: 403,
      message: "Expected same-origin 127.0.0.1 request",
    })
  if (path === "/api/solvers" && request.method === "GET") {
    return writeJsonResponse({
      response,
      status: 200,
      body: await context.solvers(),
    })
  }
  if (path === DDR3_BOARD_ROUTE && request.method === "GET") {
    if (await streamLocalBoard({ response, path: context.localBoardFile }))
      return
    return writeErrorResponse({
      response,
      status: 404,
      message:
        "The DDR3 sample Circuit JSON is unavailable. Check SI_DDR3_BOARD if set.",
    })
  }
  if (path.startsWith("/api/local-assets/") && request.method === "GET")
    return writeLocalAssetResponse({
      response,
      name: path.slice("/api/local-assets/".length),
      context,
    })
  if (path === "/api/run-solver" && request.method === "POST")
    return runSolverRequest({ request, response, context })
  let status = 404
  if (
    path === "/api/solvers" ||
    path === "/api/run-solver" ||
    path === DDR3_BOARD_ROUTE
  )
    status = 405
  writeErrorResponse({
    response,
    status,
    message: "Unknown API route or method",
  })
}

/** Cache a successful version probe and allow retry after a rejected probe. */
function createSolverLookup(
  detectSolvers: () => Promise<LocalSolvers>,
): () => Promise<LocalSolvers> {
  let solvers: Promise<LocalSolvers> | undefined
  return () => {
    solvers ??= detectSolvers().catch((error) => {
      solvers = undefined
      throw error
    })
    return solvers
  }
}

/** Same-origin local API with a shared limit for native runs and version probes. */
export function createSolverMiddleware({
  runSolver,
  maxConcurrentRuns,
  detectSolvers = detectLocalSolvers,
  modelDirectory = process.env.IBIS_MODEL_DIR ?? "models",
  boardFile = process.env.SI_DDR3_BOARD ?? join(modelDirectory, boardAsset),
  localBoardFile,
}: SolverMiddlewareOptions = {}): Middleware {
  const queue = solverQueue({
    maxConcurrentRuns,
    shared: runSolver === undefined,
  })
  const run: RunSolver =
    runSolver ?? ((request, signal) => runNativeRequest({ request, signal }))
  const context: SolverMiddlewareContext = {
    runSolver: (request, signal) => queue(() => run(request, signal), signal),
    modelDirectory,
    boardFile,
    localBoardFile,
    solvers: createSolverLookup(() => queue(detectSolvers)),
  }
  return (request, response, next) => {
    const path = request.url?.split("?")[0] ?? ""
    if (!path.startsWith("/api/")) return next()
    void routeHttpRequest({ request, response, path, context }).catch(
      (error: HttpError) =>
        writeErrorResponse({
          response,
          status: error.status ?? 400,
          message: error.message,
        }),
    )
  }
}
