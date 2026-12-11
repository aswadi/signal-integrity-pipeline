import type { RouteNet } from "../route-visual-view"

/** One unrolled net with its colored sections, node ticks and coupling bands. */
export interface RouteStripRow {
  net: RouteNet
  length: number
  /** Coloured pieces along the unrolled net; `casing` marks the piece being worked on. */
  parts?: {
    from: number
    to: number
    color: string
    casing?: boolean
  }[]
  ticks?: number[]
  /** Coupling to neighbours along the net, drawn under the bar with height growing with k. */
  bands?: {
    from: number
    to: number
    k: number
  }[]
}
