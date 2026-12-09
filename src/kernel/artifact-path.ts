import { fail } from "./fail"

/** Validate a relative POSIX path. */
export function artifactPath(raw: string): string {
  const segments = raw.split("/")
  const hasInvalidSegment = segments.some(
    (segment) => segment === "" || segment === "." || segment === "..",
  )
  // NUL is forbidden in a filesystem path.
  const nul = "\0"
  if (
    !raw ||
    raw.startsWith("/") ||
    raw.includes("\\") ||
    raw.includes(nul) ||
    hasInvalidSegment
  ) {
    const requirements =
      "artifact paths must be relative POSIX paths without empty, '.' or '..' segments"
    fail("artifact_path", `${JSON.stringify(raw)}: ${requirements}`)
  }
  return raw
}
