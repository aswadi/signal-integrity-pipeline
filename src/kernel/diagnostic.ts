import type { DiagnosticCode, DomainName } from "../modules.generated"
import type { DiagnosticInit } from "./diagnostic-init"
import type { DiagnosticSubject } from "./diagnostic-subject"

/**
 * The single error type thrown anywhere in the library.
 * `code` keeps today's bare strings ('vendor_hash', 'native_solver', ...) for back-compat;
 * `domain` says which module raised it. A code may be raised by more than one module.
 * message format stays `${code}: ${text}` so existing string matchers keep working.
 */
export class Diagnostic extends Error {
  readonly code: DiagnosticCode
  readonly domain: DomainName
  readonly subjects: readonly DiagnosticSubject[]
  readonly artifacts: readonly string[]
  readonly hint?: string
  constructor(
    domain: DomainName,
    code: DiagnosticCode,
    text: string,
    init: DiagnosticInit = {},
  ) {
    super(`${code}: ${text}`)
    this.name = "Diagnostic"
    this.domain = domain
    this.code = code
    this.subjects = init.subjects ?? []
    this.artifacts = init.artifacts ?? []
    this.hint = init.hint
  }
}
