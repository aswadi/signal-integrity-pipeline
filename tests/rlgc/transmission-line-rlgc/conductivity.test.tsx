import { test } from "bun:test"
import assert from "node:assert/strict"
import { TransmissionLineRlgcSolver } from "../../../src/rlgc"
import {
  fixtureExperiment,
  renderRoutedCopper,
} from "../../fixtures/routed-copper"
import { solveCopperExperiment } from "../../fixtures/transmission-line-rlgc"

test("conductivity changes conductor and plane resistance and cross-section identity", async () => {
  const baselineCopper = solveCopperExperiment(
    fixtureExperiment(await renderRoutedCopper()),
  )
  const { copper: geometry } = baselineCopper
  assert.ok(geometry)
  const defaultCopper = 5.8e7
  assert(
    geometry.stackup.copperLayers.every(
      ({ conductivitySm }) => conductivitySm === defaultCopper,
    ),
  )
  const results = [defaultCopper, defaultCopper / 4].map((conductivitySm) => {
    const experiment = {
      ...baselineCopper,
      copper: {
        ...geometry,
        stackup: {
          ...geometry.stackup,
          copperLayers: geometry.stackup.copperLayers.map((layer) => ({
            ...layer,
            conductivitySm,
          })),
        },
      },
    }
    const solver = new TransmissionLineRlgcSolver({
      ...experiment,
      artifactPrefix: "test",
    })
    solver.solve()
    return solver.getOutput().rlgc!.solvedWireSections[0]
  })
  const [baseline, resistive] = results
  assert.notEqual(resistive.crossSectionKey, baseline.crossSectionKey)
  assert.equal(
    resistive.rlgcMatrices.dcResistanceOhmsPerMeter[0][0] /
      baseline.rlgcMatrices.dcResistanceOhmsPerMeter[0][0],
    4,
  )
  for (const kind of [
    "totalSkinResistanceOhmsPerMeterPerSqrtHz",
    "conductorSkinResistanceOhmsPerMeterPerSqrtHz",
  ] as const) {
    assert.ok(
      Math.abs(
        resistive.rlgcMatrices[kind][0][0] / baseline.rlgcMatrices[kind][0][0] -
          2,
      ) < 1e-9,
    )
  }
  const crossSection = JSON.parse(resistive.crossSectionKey)
  assert.equal(crossSection.conductors[0].conductivitySm, defaultCopper / 4)
  assert.equal(crossSection.planes[0].conductivitySm, defaultCopper / 4)
})
