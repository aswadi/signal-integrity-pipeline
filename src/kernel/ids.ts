import { fail } from "./fail"

const ID_CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-"
/** Checks the ASCII characters permitted in a serialized simulation identifier. */
function isSafeId(id: string): boolean {
  if (!id.length) return false
  for (const char of id) if (!ID_CHARACTERS.includes(char)) return false
  return true
}
/** Require a serialized identifier safe for artifact paths and SPICE. */
export function safeId(raw: unknown): string {
  if (typeof raw === "string" && isSafeId(raw)) return raw
  return fail(
    "simulation_id",
    "Serialized simulation IDs must be safe stable identifiers",
  )
}
