/** Board coordinates and layers for each routed source trace. */
export interface TraceMeasure {
  lengthMm: number
  layers: Set<string>
}
