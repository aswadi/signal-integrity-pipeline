import { capturedIbisSources } from "./captured-ibis-sources"
import { fail } from "./diagnostics"
import { failInvalidIbisSource } from "./fail-invalid-ibis-source"
import type { IbisSources } from "./types"

/** Model bytes that serialize as exact UTF-8 in exported solver inputs. */
class IbisModelBytes extends Uint8Array {
  /** Decode only when exporting captured model bytes as JSON. */
  toJSON(): string {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      this,
    )
  }
}

/** Capture original bytes without decoding and give readers copies of byte views. */
export function captureIbisSources(
  sources: Readonly<IbisSources>,
): Readonly<IbisSources> {
  if (capturedIbisSources.has(sources)) return sources
  const prototype: unknown = sources && Object.getPrototypeOf(sources)
  if (!sources || (prototype !== Object.prototype && prototype !== null))
    fail("ibis_asset", "Expected a plain ibisSources dictionary")
  const ibisSources: IbisSources = Object.create(prototype)
  for (const assetPath of Object.keys(sources)) {
    const source = sources[assetPath]
    if (typeof source === "string") {
      Object.defineProperty(ibisSources, assetPath, {
        enumerable: true,
        value: source,
      })
      continue
    }
    let capturedBytes: Uint8Array | undefined
    if (source instanceof Uint8Array) capturedBytes = new Uint8Array(source)
    Object.defineProperty(ibisSources, assetPath, {
      enumerable: true,
      get() {
        if (!capturedBytes) return failInvalidIbisSource(assetPath)
        return new IbisModelBytes(capturedBytes)
      },
    })
  }
  capturedIbisSources.set(ibisSources, new Map())
  return Object.freeze(ibisSources)
}
