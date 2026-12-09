import { fail } from "../diagnostics"
import { isSpiceLineBreak } from "./is-spice-line-break"
import { skipSpiceWhitespace } from "./skip-spice-whitespace"
import { spiceTokenEnd } from "./spice-token-end"

/** The rewritten SPICE source and name of its prefixed wrapper. */
type NamespacedSpice = {
  source: string
  wrapper: string
}

/**
 * Prefixes every subcircuit name in a converter library so several IBIS models can share one deck.
 * Also returns the prefixed name of the top-level wrapper to instantiate.
 */
export function namespaceSpice({
  source,
  prefix,
}: {
  source: string
  prefix: string
}): NamespacedSpice {
  const names: string[] = []
  for (
    let offset = source.indexOf(".");
    offset !== -1;
    offset = source.indexOf(".", offset + 1)
  ) {
    if (offset > 0 && !isSpiceLineBreak(source[offset - 1])) continue
    const keywordEnd = offset + ".subckt".length
    if (source.slice(offset, keywordEnd).toLowerCase() !== ".subckt") continue
    const start = skipSpiceWhitespace({ source, start: keywordEnd })
    const end = spiceTokenEnd({ source, start })
    if (start === keywordEnd || start === end) continue
    names.push(source.slice(start, end))
    offset = end - 1
  }
  if (!names.length)
    fail("ibis_contract", "Converter did not emit a SPICE component wrapper")

  const renamed = new Map(
    names.map((name) => [name.toLowerCase(), `${prefix}_${name}`]),
  )
  let output = ""
  let copied = 0
  while (copied < source.length) {
    const start = skipSpiceWhitespace({ source, start: copied })
    const end = spiceTokenEnd({ source, start })
    const token = source.slice(start, end)
    output += `${source.slice(copied, start)}${renamed.get(token.toLowerCase()) ?? token}`
    copied = end
  }
  return { source: output, wrapper: `${prefix}_${names[0]}` }
}
