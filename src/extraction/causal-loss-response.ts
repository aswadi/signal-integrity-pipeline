import { causalLossPoles } from "./causal-loss"
import { crossoverPoles } from "./crossover-poles"
import type { LossPole } from "./loss-pole"

const DEFAULT_CAUSAL_LOSS_SHIFT = 0

/** The real and imaginary skin impedance and the dielectric conductance and capacitance. */
type CausalLossResponse = {
  skinReal: number
  skinImaginary: number
  dielectricReal: number
  dielectricCapacitance: number
}

/** AC response of the shifted unit skin impedance and the unit dielectric admittance, for fit evidence. */
export function causalLossResponse({
  frequency,
  shift = DEFAULT_CAUSAL_LOSS_SHIFT,
  poles = causalLossPoles(),
}: {
  frequency: number
  shift?: number
  poles?: LossPole[]
}): CausalLossResponse {
  const omega = 2 * Math.PI * frequency
  const skin = crossoverPoles({ poles, shift })
  return {
    skinReal: skin.reduce(
      (sum, pole) =>
        sum + (pole.skin * omega ** 2) / (pole.rate ** 2 + omega ** 2),
      0,
    ),
    skinImaginary: skin.reduce(
      (sum, pole) =>
        sum + (pole.skin * omega * pole.rate) / (pole.rate ** 2 + omega ** 2),
      0,
    ),
    dielectricReal: poles.reduce((sum, pole) => {
      const denominator = pole.rate ** 2 + omega ** 2
      return sum + (pole.dielectric * pole.rate * omega ** 2) / denominator
    }, 0),
    dielectricCapacitance: poles.reduce((sum, pole) => {
      const denominator = pole.rate ** 2 + omega ** 2
      return sum + (pole.dielectric * pole.rate ** 2) / denominator
    }, 0),
  }
}
