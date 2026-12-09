import type { ReferencePour, TraceWire } from "../copper-geometry-types"
import type { CopperLayer } from "../stackup"
import type { PourSurface } from "./pour-surface"
import type { ReferenceGeometry } from "./reference-geometry"

/** Resolve the nearer face of a reference layer. */
function getReferenceSurface({
  signal,
  pour,
  layer,
}: {
  signal: CopperLayer
  pour: ReferencePour
  layer: CopperLayer
}): PourSurface {
  const isAboveSignal = layer.zMinMm > signal.zMaxMm
  let surfaceZMm = layer.zMaxMm
  let verticalGapMm = signal.zMinMm - surfaceZMm
  if (isAboveSignal) {
    surfaceZMm = layer.zMinMm
    verticalGapMm = surfaceZMm - signal.zMaxMm
  }
  return {
    pour,
    reference: {
      pcbCopperPourId: pour.pcbCopperPourId,
      sourceNetId: pour.sourceNetId,
      layer: pour.layer,
      surfaceZMm,
    },
    isAboveSignal,
    verticalGapMm,
  }
}

/** A wire's copper layer and the available reference surfaces on other layers. */
interface WireReferenceSurfaces {
  signal: CopperLayer
  surfaces: PourSurface[]
}

/** Resolve and validate the copper layer for the wire and each eligible pour. */
export function getWireReferenceSurfaces({
  geometry,
  wire,
}: {
  geometry: ReferenceGeometry
  wire: TraceWire
}): WireReferenceSurfaces {
  const signal = geometry.stackup.copperLayers.find(
    (layer) => layer.name === wire.layer,
  )
  if (!signal)
    throw new Error(`${wire.pcbTraceId}: unknown copper layer ${wire.layer}`)
  const surfaces = geometry.pours.flatMap((pour) => {
    if (pour.layer === wire.layer) return []
    const layer = geometry.stackup.copperLayers.find(
      (copperLayer) => copperLayer.name === pour.layer,
    )
    if (!layer)
      throw new Error(
        `${pour.pcbCopperPourId}: unknown copper layer ${pour.layer}`,
      )
    return [getReferenceSurface({ signal, pour, layer })]
  })
  return { signal, surfaces }
}
