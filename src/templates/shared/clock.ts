import { Subscription } from "@effect/ui"
import { Effect, Stream } from "effect"

// Time in a template stays pure: `update` and `view` read `model.now`, never the system clock. The
// root starts at `clockStart` and this subscription sends the real time every 15 seconds, so relative
// times ("2 min ago") move on their own. Sample data is written against `sampleNow`; wrapping each
// time in `fresh` moves it by the same amount, so the demo always reads as if it happened just now.

/** When the sample data was written: its times are relative to this moment. */
export const sampleNow = "2026-11-30T13:45:00.000Z"

/** When the page loaded the template: the clock's first reading. */
export const clockStart: string = new Date().toISOString()

const shift = Date.parse(clockStart) - Date.parse(sampleNow)

/** A sample time, written against `sampleNow`, moved to sit as far from `clockStart`. */
export const fresh = (iso: string): string => new Date(Date.parse(iso) + shift).toISOString()

/** The person's time zone, read once as the page loads: times show as they'd read them. */
export const timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone

const units: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000]]

/** "2 minutes ago", "in 3 hours", "Nov 20": how far `iso` is from `now`. */
export const since = (iso: string, now: string): string => {
	const ms = Date.parse(iso) - Date.parse(now)
	// after a week a date reads better than a count of days
	if (Math.abs(ms) >= 7 * 86_400_000) return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone })
	const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
	for (const [unit, size] of units) if (Math.abs(ms) >= size) return rtf.format(Math.round(ms / size), unit)
	return "just now"
}

/** Sends the current time, as an ISO string, every 15 seconds. */
export const clock = <M>(ticked: (now: string) => M) =>
	Subscription.make("template-clock", null, () =>
		Stream.tick("15 seconds").pipe(Stream.mapEffect(() => Effect.sync(() => ticked(new Date().toISOString())))),
	)

/**
 * Ticks that move collaborators' cursors, every `every`. Someone who asks for less motion sees the
 * cursors stay where they are.
 */
export const presenceTicks = (every: Parameters<typeof Stream.tick>[0]): Stream.Stream<void> =>
	Stream.suspend(() => (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true ? Stream.empty : Stream.tick(every)))
