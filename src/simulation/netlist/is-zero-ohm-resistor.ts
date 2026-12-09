import type { PassiveSourceComponent } from "./passive-source-component"

/** A built-in zero-ohm resistor is an ideal connection between its terminals. */
export function isZeroOhmResistor(component: PassiveSourceComponent): boolean {
  return component.ftype === "simple_resistor" && component.resistance === 0
}
