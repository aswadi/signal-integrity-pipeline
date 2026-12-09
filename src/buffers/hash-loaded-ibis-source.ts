import { sha256 } from "../kernel"
import { capturedIbisSources } from "./captured-ibis-sources"
import type { IbisSources } from "./types"

/** Reuse the loader's private copy of the source bytes when available. */
export function hashLoadedIbisSource({
  sources,
  path,
  bytes,
}: {
  sources: Readonly<IbisSources>
  path: string
  bytes?: Uint8Array
}): string {
  const hashes = capturedIbisSources.get(sources)
  const cached = hashes?.get(path)
  if (cached !== undefined) return cached
  const hash = sha256(bytes ?? sources[path])
  hashes?.set(path, hash)
  return hash
}
