import { isAbsolute, relative } from "node:path"
import { fail } from "./diagnostics"

/** Rejects a (realpath-resolved) path outside root. */
export function contained({
  root,
  path,
}: {
  root: string
  path: string
}): string {
  const location = relative(root, path)
  if (
    location.replaceAll("\\", "/").split("/").includes("..") ||
    isAbsolute(location)
  )
    fail("file_path", `File must remain inside ${root}`)
  return path
}
