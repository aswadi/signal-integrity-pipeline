/** An undirected connection between two electrical vertices with its physical evidence. */
export interface Connection<VertexId, Evidence> {
  fromVertexId: VertexId
  toVertexId: VertexId
  evidence: Evidence
}
