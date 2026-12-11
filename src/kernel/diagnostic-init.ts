import type { DiagnosticSubject } from "./diagnostic-subject"

export interface DiagnosticInit {
  subjects?: readonly DiagnosticSubject[]
  /** Artifact paths (already in the ledger or the solver dir) that explain the failure: logs, decks. */
  artifacts?: readonly string[]
  /** One actionable sentence. */
  hint?: string
}
