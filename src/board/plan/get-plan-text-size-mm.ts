/** Keep secondary text proportional to the physical board width. */
const BOARD_WIDTH_IN_TEXT_UNITS = 52

/** Use the same secondary text size for header lines and board labels. */
export function getPlanTextSizeMm(widthMm: number): number {
  return widthMm / BOARD_WIDTH_IN_TEXT_UNITS
}
