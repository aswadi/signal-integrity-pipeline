import type { IbisSources } from "./types"

/** Reuse hashes only for captured maps whose byte getters return isolated copies. */
export const capturedIbisSources = new WeakMap<
  Readonly<IbisSources>,
  Map<string, string>
>()
