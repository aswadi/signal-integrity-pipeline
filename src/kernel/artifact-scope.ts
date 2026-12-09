import type { DomainName } from "../modules.generated"
import type { Artifact } from "./artifact"

/**
 * A directory a module is allowed to write under, stamped with the owning module.
 * Modules build paths only through a scope; the pipeline hands scopes down
 * (e.g. simulation gets `experiments/<id>`, then records numerical convergence under that experiment).
 */
export interface ArtifactScope {
  readonly owner: DomainName
  readonly prefix: string
  /** Child scope for the same owner. Use validated identifiers for dynamic segments. */
  child(...segments: string[]): ArtifactScope
  /** Same prefix, transferred to another owner (only the pipeline does this). */
  handTo(owner: DomainName): ArtifactScope
  json(name: string, value: unknown): Artifact
  text(name: string, body: string): Artifact
}
