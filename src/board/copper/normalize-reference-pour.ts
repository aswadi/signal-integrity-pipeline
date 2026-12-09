import type { PolygonEdge } from "@flatten-js/core"
import { getPourPolygon } from "@tscircuit/circuit-json-util"
import type { PcbCopperPour, Ring } from "circuit-json"
import { hypotenuse } from "../../kernel"
import type { ReferencePour } from "../copper-geometry-types"
import type { CopperPoint } from "../geometry/types"

/** One micrometre limits the polygonal approximation of curved pour boundaries. */
const POUR_CHORD_TOLERANCE_MM = 0.001

/** Tessellate a pour edge with bounded sagitta, preserving its start and axis extrema. */
function samplePourEdge(edge: PolygonEdge): CopperPoint[] {
  const shape = edge.shape
  if (!("r" in shape)) return [[shape.start.x, shape.start.y]]
  return shape.breakToFunctional().flatMap((arc) => {
    const maxAngle =
      4 *
      Math.asin(Math.min(1, Math.sqrt(POUR_CHORD_TOLERANCE_MM / (2 * arc.r))))
    const steps = Math.max(1, Math.ceil(arc.sweep / maxAngle))
    if (!Number.isFinite(steps))
      throw new Error("Reference pour has an unusable arc")
    const points: CopperPoint[] = [[arc.start.x, arc.start.y]]
    for (let index = 1; index < steps; index++) {
      const point = arc.pointAtLength((index * arc.length) / steps)
      if (point) points.push([point.x, point.y])
    }
    return points
  })
}

/** Keep shallow arcs as chords before converting bulges to ill-conditioned circle centers. */
function flattenShallowArcs(ring: Ring): Ring {
  return {
    ...ring,
    vertices: ring.vertices.map((start, index) => {
      if (start.bulge === undefined) return start
      const end = ring.vertices[(index + 1) % ring.vertices.length]
      const chordMm = hypotenuse(end.x - start.x, end.y - start.y)
      if ((Math.abs(start.bulge) * chordMm) / 2 > POUR_CHORD_TOLERANCE_MM)
        return start
      return { ...start, bulge: 0 }
    }),
  }
}

/** Normalize all Circuit JSON pour encodings using the same geometry as copper scope. */
export function normalizeReferencePour(pour: PcbCopperPour): ReferencePour[] {
  if (pour.source_net_id === undefined) return []
  let referencePour = pour
  if (pour.shape === "brep") {
    const { outer_ring, inner_rings } = pour.brep_shape
    if (outer_ring.vertices.length < 2) return []
    referencePour = {
      ...pour,
      brep_shape: {
        outer_ring: flattenShallowArcs(outer_ring),
        inner_rings: inner_rings?.map(flattenShallowArcs),
      },
    }
  }
  const outline = getPourPolygon(referencePour)
  const polygon = [...outline.faces].map((face) =>
    face.edges.flatMap(samplePourEdge),
  )
  if (!polygon[0]?.length) return []
  return [
    {
      pcbCopperPourId: pour.pcb_copper_pour_id,
      sourceNetId: pour.source_net_id,
      layer: pour.layer,
      polygon,
    },
  ]
}
