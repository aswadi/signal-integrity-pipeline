import {
  isQuiet,
  type SignalEndpoint,
  type SimulationPcbDriverReceiverChannel,
} from "../board"

/** Include a quiet driver as the last probe after the receivers. */
export function probeEndpoints(
  signal: SimulationPcbDriverReceiverChannel,
): readonly SignalEndpoint[] {
  if (isQuiet(signal)) return [...signal.receivers, signal.driver]
  return signal.receivers
}
