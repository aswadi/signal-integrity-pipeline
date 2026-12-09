import type { UnitDirection } from "../copper-geometry-types"
import { roundWireCoordinate } from "./round-wire-coordinate"

/** A rounded direction used to group parallel wires. */
export type DirectionKey = string

/** Write rounded components as numbers so signed zeros share a key. */
export function getDirectionKey(
  direction: Readonly<UnitDirection>,
): DirectionKey {
  return direction.map(roundWireCoordinate).join(",")
}
