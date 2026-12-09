import type { CircuitJson } from "../../board"

export type PassiveSourceComponent = Extract<
  CircuitJson[number],
  { type: "source_component" }
>
