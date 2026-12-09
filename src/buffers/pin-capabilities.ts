import { fail } from "./diagnostics"
import type { InspectedPin } from "./inspected-pin"

/** Whether an IBIS pin model can drive, receive or be disabled. */
export type PinCapabilities = {
  drive: boolean
  receive: boolean
  disable: boolean
}

/** Drive, receive and disable capabilities for the pinned converter’s supported IBIS model types. */
export function pinCapabilities(pin: InspectedPin): PinCapabilities {
  switch (pin.buffer.type) {
    case "input":
      return { drive: false, receive: true, disable: false }
    case "output":
      return { drive: true, receive: false, disable: false }
    case "i/o":
      return { drive: true, receive: true, disable: true }
    case "3-state":
      return { drive: true, receive: false, disable: true }
    default:
      fail(
        "ibis_capability_unsupported",
        `${pin.port}: unsupported IBIS model capability ${pin.buffer.type}`,
      )
  }
}
