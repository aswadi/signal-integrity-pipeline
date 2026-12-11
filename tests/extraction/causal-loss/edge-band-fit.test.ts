import { test } from "bun:test"
import assert from "node:assert/strict"
import { causalLossPoles, causalLossResponse } from "../../../src/extraction"

/** Twice the edge bandwidth fits below 2.5 GHz at this rise time. */
const COVERED_RISE_SECONDS = 300e-12
/** Twice the edge bandwidth exceeds 2.5 GHz at this rise time. */
const FASTER_RISE_SECONDS = 250e-12

/** The five-pole fit starts at 20 MHz and spans a frequency ratio of 125. */
const BAND_START_HZ = 20e6
const BAND_RATIO = 125
/** Resolve errors between the fit samples and estimate dC/d ln(f). */
const BAND_STEPS = 200
const SLOPE_FREQUENCY_RATIO = 1.01
/** Bound each response error against its analytic limit. */
const RELATIVE_TOLERANCE = 0.05

test("uses a passive five-pole fit when the edge fits within its band", () => {
  const band = {
    riseSeconds: COVERED_RISE_SECONDS,
    lowestStimulusFrequencyHz: BAND_START_HZ,
    maximumCrossoverRate: 0,
  }
  const poles = causalLossPoles(band)
  assert.equal(poles.length, 5)
  assert.deepEqual(
    causalLossPoles({ ...band, riseSeconds: FASTER_RISE_SECONDS }),
    causalLossPoles(),
  )
  assert.ok(
    poles.every(
      ({ rate, skin, dielectric }) =>
        Number.isFinite(rate) && rate > 0 && skin > 0 && dielectric > 0,
    ),
  )
  for (let i = 0; i <= BAND_STEPS; i++) {
    const frequency = BAND_START_HZ * BAND_RATIO ** (i / BAND_STEPS)
    const response = causalLossResponse({ frequency, poles })
    const skin = Math.sqrt(frequency)
    const conductance = response.dielectricReal / (2 * Math.PI * frequency)
    const higher = causalLossResponse({
      frequency: frequency * SLOPE_FREQUENCY_RATIO,
      poles,
    })
    const slope =
      (higher.dielectricCapacitance - response.dielectricCapacitance) /
      Math.log(SLOPE_FREQUENCY_RATIO)
    assert.ok(Math.abs(response.skinReal / skin - 1) < RELATIVE_TOLERANCE)
    assert.ok(Math.abs(response.skinImaginary / skin - 1) < RELATIVE_TOLERANCE)
    assert.ok(
      Math.abs(response.skinImaginary / response.skinReal - 1) <
        RELATIVE_TOLERANCE,
    )
    assert.ok(Math.abs(conductance - 1) < RELATIVE_TOLERANCE)
    assert.ok(
      Math.abs(slope / ((-2 / Math.PI) * conductance) - 1) < RELATIVE_TOLERANCE,
    )
  }
})
