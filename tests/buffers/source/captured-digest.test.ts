import { test } from "bun:test"
import assert from "node:assert/strict"
import {
  captureIbisSources,
  hashIbisSource,
  loadModelSource,
} from "../../../src/buffers"
import { sha256 } from "../../../src/kernel"

test("hashing a captured IBIS entry ignores modified copies of its bytes", () => {
  const path = "model.ibs"
  const original = new TextEncoder().encode("[IBIS Ver] 5.0")
  const sources = captureIbisSources({ [path]: original })
  const bytes = sources[path]
  assert.ok(bytes instanceof Uint8Array)
  bytes[0] = 0x41

  const input = { sources, path, bytes }
  assert.equal(hashIbisSource(input), sha256(original))

  const loaded = loadModelSource({
    sources,
    model: {
      pipelineId: "test",
      ibis_model_asset: {
        project_relative_path: path,
        url: "https://vendor.example/model.ibs",
        mimetype: "text/plain",
      },
    },
  })
  assert.deepEqual([...loaded.bytes], [...original])
  assert.equal(loaded.evidence.rawSourceSha256, sha256(original))
})
