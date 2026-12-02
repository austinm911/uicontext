import { Context, Duration, Effect } from "effect"

// What the in-memory sample services share: a little latency, so loading states and optimistic edits
// show as they will against a real backend. Tests set it to zero:
//
//   Layer.succeed(SampleLatency, 0)

/** Milliseconds a sample service waits before it answers. */
export const SampleLatency: Context.Reference<number> = Context.Reference<number>("templates/SampleLatency", {
	defaultValue: () => 160,
})

/** Waits the sample latency, then runs `effect`: a stand-in for a round trip to the server. */
export const roundTrip = <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
	Effect.flatMap(Effect.service(SampleLatency), (ms) => (ms > 0 ? Effect.andThen(Effect.sleep(Duration.millis(ms)), effect) : effect))
