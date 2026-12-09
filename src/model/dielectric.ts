/** Laminate loss and planar soldermask properties. */
export interface Dielectric {
  readonly maskThicknessMm: number
  readonly maskRelativePermittivity: number
  readonly maskLossTangent: number
  readonly laminateLossTangent: number
}
