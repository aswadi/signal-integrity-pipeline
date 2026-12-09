import type { DiagnosticCode, DomainName } from "../modules.generated"
import { Diagnostic } from "./diagnostic"
import type { DiagnosticInit } from "./diagnostic-init"

/**
 * Per-module failer. Each module calls this exactly once, in its own `diagnostics.ts`
 * or alongside its sole caller. scripts/check-modules.ts parses the literal tuple to build
 * the global DiagnosticCode union in modules.generated.ts. A code not in the tuple is a type error.
 */
export function diagnostics<
  const D extends DomainName,
  const C extends readonly string[],
>(
  domain: D,
  codes: C,
): (
  code: C[number] & DiagnosticCode,
  text: string,
  init?: DiagnosticInit,
) => never {
  void codes
  return (code, text, init) => {
    throw new Diagnostic(domain, code, text, init)
  }
}
