import { fail } from "./diagnostics"

/** NUL is invalid in a file path. */
const NULL_CHARACTER = "\0"

/** Same rule as model-source.ts relativeFile (buffers owns the IBIS copy; adapters keeps its own). */
export function relativeFile(path: string): string {
  const invalidPath =
    !path ||
    ["\\", ":", NULL_CHARACTER].some((character) => path.includes(character)) ||
    path.split("/").some((part) => !part || part === "." || part === "..")
  if (invalidPath) {
    fail("file_path", `Expected a safe project-relative file path: ${path}`)
  }
  return path
}
