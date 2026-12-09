import { test } from "bun:test"
import assert from "node:assert/strict"
import { availableParallelism } from "node:os"
import { createNativeSolver } from "../../../src/adapters"
import { DEFAULT_MAX_CONCURRENT_RUNS } from "../../../src/solver"
import {
  nativeMiddlewareFixture,
  nativeMiddlewareRequest,
  postNativeMiddleware,
} from "../../fixtures/solver-middleware-native"

test("middleware with a custom version probe shares slots with direct native runs", async () => {
  const fixture = await nativeMiddlewareFixture({
    detectSolvers: async () => ({ ngspice: { available: false } }),
  })
  const run = createNativeSolver()
  const slots = Math.max(
    1,
    Math.min(DEFAULT_MAX_CONCURRENT_RUNS, availableParallelism() - 1),
  )
  const names = Array.from({ length: slots }, (_, index) => `native-${index}`)
  const direct = Promise.all(
    names.map((name) => run(nativeMiddlewareRequest(name))),
  )
  let http: Promise<Response> | undefined
  try {
    await Promise.all(names.map(fixture.started))
    http = postNativeMiddleware({ fixture, name: "http" })
    await fixture.observed.get("http")!.promise
    await fixture.release("http")
    const early = await Promise.race([http, Bun.sleep(200)])
    assert.equal(early, undefined, "the queue is full")
    await fixture.release(names[0])
    assert.equal((await http).status, 200)
  } finally {
    await Promise.all(names.map(fixture.release))
    await Promise.allSettled([direct, http])
    await fixture.close()
  }
})
