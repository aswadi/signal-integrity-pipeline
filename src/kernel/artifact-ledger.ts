import type { Artifact } from "./artifact"
import { fail } from "./fail"
import type { FileMap } from "./file-map"

/**
 * Immutable, append-only collection of artifacts. Owned by the pipeline module alone:
 * no other module holds a ledger, so there is exactly one writer of the output FileMap.
 * Tests: tests/kernel/index.test.ts (collision, sorted keys).
 */
export class ArtifactLedger {
  private constructor(
    private readonly entries: ReadonlyMap<string, Artifact>,
  ) {}
  /** The starting ledger with no artifacts; build up from here with add(). */
  static empty(): ArtifactLedger {
    return new ArtifactLedger(new Map())
  }
  /** Fails 'artifact_collision' if any path is already present (even with an identical body). */
  add(artifacts: readonly Artifact[]): ArtifactLedger {
    const next = new Map(this.entries)
    for (const a of artifacts) {
      if (next.has(a.path)) {
        const prior = next.get(a.path)!
        fail(
          "artifact_collision",
          `${a.path}: written by ${prior.owner} and again by ${a.owner}`,
          { subjects: [{ kind: "artifact", id: a.path }] },
        )
      }
      next.set(a.path, a)
    }
    return new ArtifactLedger(next)
  }
  /** True when some artifact has already been recorded at this path. */
  has(path: string): boolean {
    return this.entries.has(path)
  }
  /** Body of the artifact at this path, or undefined when nothing was written there. */
  get(path: string): string | undefined {
    return this.entries.get(path)?.body
  }
  /** Keys sorted by code point => byte-identical FileMap for identical inputs (determinism). */
  seal(): FileMap {
    const files: FileMap = Object.create(null)
    const paths = [...this.entries.keys()].sort()
    for (const path of paths) files[path] = this.entries.get(path)!.body
    return files
  }
}
