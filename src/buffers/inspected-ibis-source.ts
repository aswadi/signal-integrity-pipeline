import type { IbisDocument } from "@tscircuit/ibis-to-spice"

/** One inspected IBIS source and the digest of its original bytes. */
export interface InspectedIbisSource {
  document: IbisDocument
  sourceSha256: string
}
