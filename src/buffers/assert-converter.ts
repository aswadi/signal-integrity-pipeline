import * as converter from "@tscircuit/ibis-to-spice"
import { fail } from "./diagnostics"

/** Fails 'converter_version' when the pinned general converter API is unavailable. */
export function assertConverter({
  convertIbisModelToSpice,
}: {
  convertIbisModelToSpice?: unknown
} = converter): void {
  if (typeof convertIbisModelToSpice !== "function")
    fail(
      "converter_version",
      "Install the pinned upstream general IBIS converter",
    )
}
