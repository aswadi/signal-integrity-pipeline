import type { Scope } from "../../model"
import { channelCopperScopeWithBounds } from "./channel-copper-scope-with-bounds"
import type { CopperScopeOptions } from "./copper-scope-options"

/** Select the channel's copper and its nearby copper. */
export function channelCopperScope(options: CopperScopeOptions): Scope {
  return channelCopperScopeWithBounds(options).scope
}
