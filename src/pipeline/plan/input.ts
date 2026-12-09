import {
  type SimulationPcbTransientChannelSimulation,
  type SimulationPcbTransientChannelSimulationId,
  validateCircuitRecords,
} from "../../board"
import {
  captureIbisSources,
  validateIbisSwitchingCoefficientTolerance,
} from "../../buffers"
import { safeId, snapshot } from "../../kernel"
import type { Board } from "../../model"

import { listChannelSimulations, validateNearbyGapMm } from "../signals"

/** A named simulation declaration and its validated artifact ID. */
export interface ValidatedChannelSimulation {
  channelSimulation: SimulationPcbTransientChannelSimulation
  simulationPcbTransientChannelSimulationId: SimulationPcbTransientChannelSimulationId
}

/** Validated nearby copper gap and ordered declarations after board validation. */
export interface ValidatedBoard {
  nearbyGapMm: number
  channelSimulations: ValidatedChannelSimulation[]
}

/** Check the board and simulation settings once, including for empty boards. */
export function validatePlanningBoard({
  circuitJson,
  ibisSwitchingCoefficientTolerance,
  nearbyGapMm,
}: Board): ValidatedBoard {
  validateCircuitRecords(circuitJson)
  validateIbisSwitchingCoefficientTolerance(ibisSwitchingCoefficientTolerance)
  const channelSimulations = listChannelSimulations(circuitJson).map(
    (channelSimulation) => ({
      channelSimulation,
      simulationPcbTransientChannelSimulationId: safeId(
        channelSimulation.simulation_pcb_transient_channel_simulation_id,
      ),
    }),
  )
  return {
    channelSimulations,
    nearbyGapMm: validateNearbyGapMm(nearbyGapMm),
  }
}

/** Isolate the board while leaving IBIS validation to the referenced model loader. */
export function captureBoard(input: Board): Board {
  return Object.freeze({
    circuitJson: structuredClone(input.circuitJson),
    nearbyGapMm: input.nearbyGapMm,
    ibisSwitchingCoefficientTolerance: input.ibisSwitchingCoefficientTolerance,
    captureDrivers: input.captureDrivers,
    disabledAggressorPorts: snapshot(input.disabledAggressorPorts),
    materials: snapshot(input.materials),
    ibisSources: captureIbisSources(input.ibisSources),
  })
}
