import type { DomainName } from "../modules.generated"

/** One file a module produced. The owner tag is how the ledger enforces single-writer. */
export interface Artifact {
  readonly owner: DomainName
  readonly path: string
  readonly body: string
}
