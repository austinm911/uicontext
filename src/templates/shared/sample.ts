import { Clock, Context, Duration, Effect } from "effect"
import { sampleNow } from "./clock.ts"

// What the in-memory sample services share: a little latency, so loading states and optimistic edits
// show as they will against a real backend, and the time the sample data is moved to. Tests set the
// latency to zero:
//
//   Layer.succeed(SampleLatency, 0)

/** Milliseconds a sample service waits before it answers. */
export const SampleLatency: Context.Reference<number> = Context.Reference<number>("templates/SampleLatency", {
	defaultValue: () => 160,
})

/** Waits the sample latency, then runs `effect`: a stand-in for a round trip to the server. */
export const roundTrip = <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
	Effect.flatMap(Effect.service(SampleLatency), (ms) => (ms > 0 ? Effect.andThen(Effect.sleep(Duration.millis(ms)), effect) : effect))

const DAY = 86_400_000

/**
 * Moves sample times from when the data was written (`sampleNow`) to when the service starts, so the
 * demo always reads fresh: a comment written 15 minutes before `sampleNow` reads "15 min ago", and a
 * task due two days after it is due in two days. `instant` keeps the exact distance; `day` moves a
 * calendar date (or the date of an ISO time, keeping its clock time) by whole days.
 */
export interface SampleTime {
	readonly instant: (iso: string) => string
	readonly day: (date: string) => string
}

/** The sample shift for a service that starts at `now` (milliseconds since the epoch). */
export const sampleTimeAt = (now: number): SampleTime => {
	const written = Date.parse(sampleNow)
	const days = Math.floor(now / DAY) - Math.floor(written / DAY)
	return {
		instant: (iso) => new Date(Date.parse(iso) + now - written).toISOString(),
		day: (date) => {
			const moved = new Date(Date.parse(date.length === 10 ? `${date}T00:00:00.000Z` : date) + days * DAY).toISOString()
			return date.length === 10 ? moved.slice(0, 10) : moved
		},
	}
}

/** The sample shift for a service starting now, from the Effect clock. */
export const sampleTime: Effect.Effect<SampleTime> = Effect.map(Clock.currentTimeMillis, sampleTimeAt)
