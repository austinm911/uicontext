import { Subscription } from "@effect/ui"
import { Effect, Stream } from "effect"

// Time in a template stays pure: `update` and `view` read `model.now`, never the system clock. The
// root starts at `sampleNow` (when the sample data was written) and this subscription sends the real
// time every 15 seconds, so relative times ("2 min ago") move on their own.

/** When the sample data was written; a template's clock starts here and moves to the real time. */
export const sampleNow = "2026-11-30T13:45:00.000Z"

/** Sends the current time, as an ISO string, every 15 seconds. */
export const clock = <M>(ticked: (now: string) => M) =>
	Subscription.make("template-clock", null, () =>
		Stream.tick("15 seconds").pipe(Stream.mapEffect(() => Effect.sync(() => ticked(new Date().toISOString())))),
	)
