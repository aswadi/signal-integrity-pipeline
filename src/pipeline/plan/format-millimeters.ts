/** Format a board dimension with trimmed decimals. */
export function formatMillimeters(lengthMm: number): string {
  return `${Number(lengthMm.toFixed(2))} mm`
}
