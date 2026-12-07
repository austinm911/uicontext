import { Effect, Layer } from "effect"
import { TestClock } from "effect/testing"
import { describe, expect, it } from "vitest"
import { ClockOffset, sampleClock, sampleNow } from "../../src/templates/shared/clock.ts"

// The templates run on the sample data's time by default. A host that serves a template real data
// provides `ClockOffset` 0, and then the template's clock is the Effect clock itself.

const onTestClock = <A, E>(effect: Effect.Effect<A, E>, layer: Layer.Layer<never> = Layer.empty) =>
	Effect.runPromise(effect.pipe(Effect.provide(Layer.mergeAll(TestClock.layer(), layer))))

describe("template clock", () => {
	it("reads the sample time by default", () =>
		onTestClock(Effect.gen(function* () {
			const offset = yield* ClockOffset
			// the offset puts the clock at the sample's time, give or take the time since the module loaded
			expect(Math.abs(offset - (Date.parse(sampleNow) - Date.now()))).toBeLessThan(60_000)
			expect(yield* sampleClock).toBe(offset)
			yield* TestClock.adjust("1 minute")
			expect(yield* sampleClock).toBe(offset + 60_000)
		})))

	it("reads the Effect clock exactly once a host provides ClockOffset 0", () =>
		onTestClock(Effect.gen(function* () {
			expect(yield* sampleClock).toBe(0)
			yield* TestClock.adjust("15 seconds")
			expect(yield* sampleClock).toBe(15_000)
		}), Layer.succeed(ClockOffset, 0)))
})
