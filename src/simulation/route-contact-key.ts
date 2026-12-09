import type { CopperPoint, TraceWire } from "../board"

/** A copper layer and its rounded board coordinates. */
export type RouteContactKey = string

/** Number of decimal places used to group points at wire contacts (in mm). */
const CONTACT_PRECISION = 6

/** Identify a contact by its copper layer and rounded board position. */
export function routeContactKey({
  layer,
  point,
}: {
  layer: TraceWire["layer"]
  point: Readonly<CopperPoint>
}): RouteContactKey {
  const coordinates = point
    .map((value) => value.toFixed(CONTACT_PRECISION))
    .join(",")
  return `${layer}:${coordinates}`
}
