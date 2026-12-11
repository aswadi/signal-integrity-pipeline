import type { Connection } from "./connection"

/** Electrical vertices indexed by their incident connections. */
export type ConnectionGraph<VertexId, Evidence> = ReadonlyMap<
  VertexId,
  readonly Connection<VertexId, Evidence>[]
>
