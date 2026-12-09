import type { Artifact } from "./artifact"

/** Every domain operation that writes files returns its value plus the files; it never mutates a shared map. */
export interface Produced<T> {
  readonly value: T
  readonly artifacts: readonly Artifact[]
}
