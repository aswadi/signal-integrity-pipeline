import type { Point } from "graphics-debug"
import type { CopperPoint } from "../geometry/types"

/** Use the same vertical axis for graphics and PCB coordinates. */
export function toBoardPoint([x, y]: Readonly<CopperPoint>): Point {
  return { x, y }
}
