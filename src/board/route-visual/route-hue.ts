/** A hue as a colour; `lightness` separates differential legs and section tones. */
export function routeHue({
  hue,
  lightness = 62,
  alpha = 1,
}: {
  hue: number
  lightness?: number
  alpha?: number
}): string {
  return `hsla(${Math.round(hue) % 360}, 90%, ${lightness}%, ${alpha})`
}
