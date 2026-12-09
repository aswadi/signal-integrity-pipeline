import * as base from "circuit-json"
import type { z } from "zod"

/** Picks the circuit-json schema by record type, or by ftype for source components. */
export function recordSchema(record: {
  type: string
  ftype?: string
}): z.ZodTypeAny | undefined {
  let schemaName = record.type
  if (record.type === "source_component") schemaName = `source_${record.ftype}`
  // biome-ignore lint/performance/noDynamicNamespaceImportAccess: Record types select their registered schema at runtime.
  return base[schemaName as keyof typeof base] as z.ZodTypeAny | undefined
}
