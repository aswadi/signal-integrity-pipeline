/** Cap the conductor share so the remaining skin matrix stays diagonally dominant. */
export function conductorSkinShare({
  strip,
  diagonal,
  coupling,
}: {
  strip: number
  diagonal: number
  coupling: number
}): number {
  return Math.max(0, Math.min(strip, diagonal - coupling))
}
