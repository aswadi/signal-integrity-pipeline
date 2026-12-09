import { cju } from "@tscircuit/circuit-json-util"
import type { Viewbox } from "graphics-debug"
import { getBoardBounds as planBoardBox } from "../plan/get-board-bounds"
import type { CircuitJson } from "../schema"

/** Reuse the plan bounds for the debugger's board overlay. */
export function getBoardBounds(circuit: CircuitJson): Viewbox {
  return planBoardBox(cju([...circuit]))
}
