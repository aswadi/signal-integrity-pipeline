import type {
  SimulationPcbDriverReceiverChannel,
  SourceNetId,
  SourcePortId,
} from "../board"

/** Driver pins, named nets and edge times from validated channel endpoints. */
export interface SignalIndex {
  driven: Map<SourcePortId, SimulationPcbDriverReceiverChannel>
  topology: Map<SourcePortId | SourceNetId, string>
  edgeTimesSeconds: number[]
}
