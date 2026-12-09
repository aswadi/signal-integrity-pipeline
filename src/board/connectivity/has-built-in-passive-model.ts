/** Identify components with a built-in resistor, capacitor or inductor model. */
export function hasBuiltInPassiveModel(component: { ftype: string }): boolean {
  return ["simple_resistor", "simple_capacitor", "simple_inductor"].includes(
    component.ftype,
  )
}
