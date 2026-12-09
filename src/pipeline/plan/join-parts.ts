/** Join names or quantities as they would appear in a sentence. */
export function joinParts(parts: readonly string[]): string {
  if (parts.length <= 2) return parts.join(" and ")
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`
}
