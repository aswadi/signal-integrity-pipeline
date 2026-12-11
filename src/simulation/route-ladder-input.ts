import type { Rlgc } from "../model"
import type { RouteEndpoint } from "./channel-network-assembly"

export interface RouteLadderInput {
  extracted: Rlgc
  endpoint: RouteEndpoint
  riseSeconds: number
  lowestStimulusFrequencyHz?: number
  refinement?: number
  cellsPerRise?: number
}
