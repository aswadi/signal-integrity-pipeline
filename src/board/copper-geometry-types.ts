import type { Copper } from "../model"

/** A direction vector normalized to one and without units. */
export type UnitDirection = [x: number, y: number]

/** A straight conductor with physical endpoints and projections on its canonical axes. */
export type TraceWire = Copper["wires"][number]

/** An ideal connection from an original wire to the merged centerline. */
export type WireJoin = NonNullable<TraceWire["joins"]>[number]

/** A longitudinal interval containing wires with a shared reference profile. */
export type WireSection = Copper["sections"][number]

/** A copper surface or nearby edge used as an electrical reference. */
export type ReferenceSurface = WireSection["references"][number]

/** A physical via on every layer where it can contact routed copper. */
export type CopperVia = Copper["vias"][number]

/** A real pad contact and the wire reached from that pad. */
export type PadContact = Copper["padContacts"][number]

/** A reference pour with an outline and any cutouts. */
export type ReferencePour = Copper["pours"][number]
