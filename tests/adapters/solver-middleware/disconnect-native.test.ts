import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { test } from "node:test"
import { setTimeout as sleep } from "node:timers/promises"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import {
  nativeMiddlewareFixture,
  postNativeMiddleware,
} from "../../fixtures/solver-middleware-native"

test(
  "disconnect cancels queued requests and terminates running ngspice before reuse",
  { timeout: 10_000 },
  async () => {
    // Exercise the real Vite backend runtime. Bun's HTTP shim misses response close.
    if (process.versions.bun) {
      await promisify(execFile)(
        "node",
        ["--import", "tsx", "--test", fileURLToPath(import.meta.url)],
        { timeout: 8_000 },
      )
      return
    }
    const fixture = await nativeMiddlewareFixture({ maxConcurrentRuns: 1 })
    const active = new AbortController()
    const queued = new AbortController()
    const activeReply = assert.rejects(
      postNativeMiddleware({ fixture, name: "active", signal: active.signal }),
      { name: "AbortError" },
    )
    let next: Promise<Response> | undefined
    try {
      const pid = await fixture.started("active")
      const queuedReply = assert.rejects(
        postNativeMiddleware({
          fixture,
          name: "queued",
          signal: queued.signal,
        }),
        { name: "AbortError" },
      )
      await fixture.observed.get("queued")!.promise
      queued.abort()
      await queuedReply
      await fixture.release("next")
      next = postNativeMiddleware({ fixture, name: "next" })
      await fixture.observed.get("next")!.promise
      active.abort()
      await activeReply

      const result = await Promise.race([
        next,
        sleep(1000, undefined, { ref: false }),
      ])
      assert.equal(
        result?.status,
        200,
        "both disconnected jobs released the queue",
      )
      assert.throws(() => process.kill(pid, 0), { code: "ESRCH" })
    } finally {
      await fixture.release("active")
      await fixture.release("queued")
      await Promise.allSettled([activeReply, next])
      await fixture.close()
    }
  },
)
