import { hashLoadedIbisSource } from "./hash-loaded-ibis-source"
import type { IbisSources } from "./types"

/** Hash the IBIS entry for this path. */
export function hashIbisSource({
  sources,
  path,
}: {
  sources: Readonly<IbisSources>
  path: string
}): string {
  return hashLoadedIbisSource({ sources, path })
}
