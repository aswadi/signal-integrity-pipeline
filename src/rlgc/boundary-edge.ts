/** Segment geometry and material for a conductor or dielectric edge. */
export interface BoundaryEdge {
  startXMm: number
  startZMm: number
  endXMm: number
  endZMm: number
  conductorIndex: number
  relativePermittivity: number
  lossTangent: number
  permittivityContrast?: number
  contrastLossDerivative?: number
  steps: number
}
