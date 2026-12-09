import type { GraphicsObject, Viewbox } from "graphics-debug"
import type { CircuitJson } from "../schema"

/** The drawing, board and render dimensions for one board picture. */
export interface BoardPictureInput {
  circuit: CircuitJson
  drawing: GraphicsObject
  width: number
  height: number
  region?: Viewbox
}
