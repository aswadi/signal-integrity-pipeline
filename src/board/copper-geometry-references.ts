import { hypotenuse } from "../kernel"
import { containsReferenceInterval } from "./copper/contains-reference-interval"
import { getWirePoint } from "./copper/get-wire-point"
import { getWireReferenceSurfaces } from "./copper/get-wire-reference-surfaces"
import type { LongitudinalInterval } from "./copper/longitudinal-interval"
import { measurePourBoundsGapMm } from "./copper/measure-pour-bounds-gap-mm"
import { measurePourGapMm } from "./copper/measure-pour-gap-mm"
import type { PourSurface } from "./copper/pour-surface"
import type { ReferenceGeometry } from "./copper/reference-geometry"
import {
  getEdgeCoverage,
  MAX_REFERENCE_EDGE_DISTANCE_MM,
} from "./copper-geometry-reference-range"
import type { ReferenceSurface, TraceWire } from "./copper-geometry-types"
import { polygonContains } from "./geometry/polygon"
import type { CopperPoint } from "./geometry/types"
import type { CopperLayer } from "./stackup"

/** A reference candidate with the actual distance used to select it. */
interface ReferenceCandidate {
  reference: ReferenceSurface
  distanceMm: number
}

/** Find the nearest reference edge when the centerline crosses no reference copper. */
function findEdgeReference({
  point,
  surfaces,
  signal,
  wire,
  interval,
}: {
  point: CopperPoint
  surfaces: PourSurface[]
  signal: CopperLayer
  wire: TraceWire
  interval?: LongitudinalInterval
}): ReferenceSurface[] {
  let nearest: ReferenceCandidate | undefined
  for (const surface of surfaces) {
    const { reference, pour, verticalGapMm, isAboveSignal } = surface
    // The bounding-box gap never exceeds the edge gap, so this only skips pours already out of range.
    if (
      measurePourBoundsGapMm({ point, pour }) >= MAX_REFERENCE_EDGE_DISTANCE_MM
    )
      continue
    const lateralGapMm = measurePourGapMm({ point, pour })
    const distanceMm = hypotenuse(verticalGapMm, lateralGapMm)
    if (distanceMm >= MAX_REFERENCE_EDGE_DISTANCE_MM) continue
    if (nearest && nearest.distanceMm <= distanceMm) continue
    if (
      interval &&
      !getEdgeCoverage({ wire, pour, verticalGapMm }).some((coverage) =>
        containsReferenceInterval({ coverage, interval }),
      )
    )
      continue
    let surfaceZMm = signal.zMinMm - distanceMm
    if (isAboveSignal) surfaceZMm = signal.zMaxMm + distanceMm
    nearest = {
      reference: { ...reference, surfaceZMm, lateralGapMm },
      distanceMm,
    }
  }
  if (!nearest) return []
  return [nearest.reference]
}

/** Find the nearest occupied reference surface above and below the wire. */
export function findWireReferences({
  geometry,
  wire,
  positionMm,
  interval,
}: {
  geometry: ReferenceGeometry
  wire: TraceWire
  positionMm: number
  interval?: LongitudinalInterval
}): ReferenceSurface[] {
  const point = getWirePoint({ wire, positionMm })
  const { signal, surfaces } = getWireReferenceSurfaces({ geometry, wire })
  let above: PourSurface | undefined
  let below: PourSurface | undefined
  for (const surface of surfaces) {
    if (!polygonContains({ point, polygon: surface.pour.polygon })) continue
    if (surface.isAboveSignal) {
      if (!above || surface.verticalGapMm < above.verticalGapMm) above = surface
    } else if (!below || surface.verticalGapMm < below.verticalGapMm) {
      below = surface
    }
  }
  const occupied: ReferenceSurface[] = []
  if (below) occupied.push(below.reference)
  if (above) occupied.push(above.reference)
  if (occupied.length) return occupied
  return findEdgeReference({ point, surfaces, signal, wire, interval })
}
