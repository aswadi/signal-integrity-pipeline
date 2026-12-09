import { fail } from "./diagnostics"

/** Report an asset value whose runtime type cannot contain IBIS text or bytes. */
export function failInvalidIbisSource(path: string): never {
  return fail("ibis_asset", `${path}: expected a string or Uint8Array`)
}
