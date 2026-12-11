import { fail } from "./diagnostics"

/** NUL is invalid in a file path. */
const NULL_CHARACTER = "\0"

/** Portable relative paths used by the explicit Node adapter as well as file maps. */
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
