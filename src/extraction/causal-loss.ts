const DEFAULT_CAUSAL_LOSS_SHIFT = 0

/** Positive-real Foster quadrature: sqrt(s), and a finite-band constant-loss-tangent dielectric. */
export interface LossPole {
  rate: number
  skin: number
  dielectric: number
}

/** Skin weight / sqrt(rate) and dielectric weight per pole, a nonnegative least-squares fit of Zs = (1 + j) sqrt(f)
 * and of a constant loss tangent (G = w, dC/d ln w = -(2/pi) G/w) over 10 MHz–5 GHz. The interior weights stay near the
 * log-uniform Stieltjes quadrature (0.2197, 0.7788); the end poles absorb the truncated tails.
 * Worst error in band: 0.8% skin magnitude and phase, 0.2% dielectric G, 1.0% Kramers–Kronig slope.
 */
const skinWeights = [
  0.617084, 0.126051, 0.234089, 0.215091, 0.222717, 0.215633, 0.232706,
  0.127446, 0.617523,
]
/** Dielectric weights from the same fit, in pole order. */
const dielectricWeights = [
  1.22314, 0.743928, 0.775148, 0.781415, 0.776727, 0.781436, 0.774987, 0.743842,
  1.22581,
]

/** Log10 of the first pole's frequency in Hz. */
const FIRST_POLE_LOG_FREQUENCY = 6.25
/** Log10 span of the full pole range in Hz. */
const POLE_LOG_FREQUENCY_RANGE = 4.25

/** Upper frequency of the five-pole fit in Hz. */
const EDGE_LOSS_BAND_HZ = 2.5e9
/** Cover twice the estimated edge bandwidth (0.35 / rise time). */
const MINIMUM_EDGE_RISE_SECONDS = (2 * 0.35) / EDGE_LOSS_BAND_HZ

/** Frequency in Hz, skin weight divided by sqrt(rate), and dielectric weight.
 * Fit over 10 MHz–2.5 GHz with positive weights and free pole frequencies.
 * Constraints bound skin resistance, reactance and their ratio, dielectric
 * conductance, and dispersion slope within 5%. The objective minimizes the
 * maximum shifted skin and dielectric dispersion errors against the wide fit.
 */
const edgeLossCoefficients = [
  [4585697.54, 0.63366925, 1.65030302],
  [30952825.5, 0.23359006, 1.07454609],
  [161597220, 0.34083346, 1.0588085],
  [843493173, 0.21327084, 1.07178975],
  [5690558130, 0.67556798, 1.64063325],
] as const

/** Choose five negative real poles for covered edges and nine for the wider band. */
export function causalLossPoles(riseSeconds?: number): LossPole[] {
  if (riseSeconds !== undefined && riseSeconds >= MINIMUM_EDGE_RISE_SECONDS) {
    return edgeLossCoefficients.map(([frequency, skin, dielectric]) => {
      const rate = 2 * Math.PI * frequency
      return { rate, skin: skin * Math.sqrt(rate), dielectric }
    })
  }
  return skinWeights.map((skin, i) => {
    const logFrequency =
      FIRST_POLE_LOG_FREQUENCY +
      (POLE_LOG_FREQUENCY_RANGE * i) / (skinWeights.length - 1)
    const rate = 2 * Math.PI * 10 ** logFrequency
    return {
      rate,
      skin: skin * Math.sqrt(rate),
      dielectric: dielectricWeights[i],
    }
  })
}

/**
 * Rate shift that turns R_dc + S z(s) into R_dc + S (z(s + shift) - z(shift)). With z(s) = sqrt(s / pi), the series
 * impedance becomes sqrt(R_dc^2 + S^2 s / pi): exactly R_dc at DC, rising as f^2 just above it, and S (1 + j) sqrt(f)
 * once skin effect dominates. The plain sum R_dc + S z(s) counts both asymptotes at once through the crossover.
 */
export function skinCrossover({
  dcResistance,
  skinResistance,
}: {
  dcResistance: number
  skinResistance: number
}): number {
  if (!(skinResistance > 0)) return 0
  return Math.PI * (dcResistance / skinResistance) ** 2
}

/** Foster stages of z(s + shift) - z(shift): every R || L stage keeps positive elements, so it stays passive. */
export function crossoverPoles({
  poles,
  shift,
}: {
  poles: LossPole[]
  shift: number
}): LossPole[] {
  return poles.map((pole) => ({
    rate: pole.rate + shift,
    skin: (pole.skin * pole.rate) / (pole.rate + shift),
    dielectric: pole.dielectric,
  }))
}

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
