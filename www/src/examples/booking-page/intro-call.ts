import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Slot } from "../../../../src/schedule/Availability.ts"
import { BookingDetails, BookingPage } from "../../../../src/schedule/Booking.ts"
import { expandEvents, millis } from "../../../../src/schedule/Events.ts"
import { hours, now, teamEvents } from "../_shared/schedule.ts"

// Maya's intro call, seen from Berlin. The open days and times follow her hours, her calendar and
// a ten-minute buffer; the first time someone books is taken, as if another visitor got there
// first, so the page says so and the visitor picks again. The confirmation downloads a calendar file.

const Message = UiSchema.TaggedEnum({
	RequestedBooking: { request: Schema.String, start: Schema.String, end: Schema.String, duration: Schema.Int, timeZone: Schema.String, details: BookingDetails },
})

const busy = expandEvents(teamEvents.filter((e) => e.free !== true), now, "2027-02-15T00:00:00Z").filter((o) => o.allDay !== true).map((o) => ({ start: o.start, end: o.end }))

export const IntroCall = Html.component({
	name: "IntroCall",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome), taken: Schema.Array(Slot), tries: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ outcome: null, taken: [], tries: 0 }),
	update: {
		RequestedBooking: ($, { request, start, end }) =>
			$.model.tries === 0
				? $.evolve({ outcome: { _tag: "Refused", request, reason: "Someone just took that time. Pick another." }, taken: [{ start, end }], tries: 1 })
				: $.evolve({ outcome: { _tag: "Accepted", request }, tries: (n) => n + 1 }),
	},
	view: (h, { outcome, taken }) =>
		BookingPage(h, {
			props: {
				host: { id: "maya", name: "Maya Okafor", title: "Head of product", email: "maya@northwind.example" },
				eventType: { id: "intro", title: "Intro call", durations: [30, 15], location: "Video call", description: "A first conversation about what you're building and whether Northwind fits. Bring questions." },
				availability: hours,
				busy: [...busy, ...taken].sort((a, b) => millis(a.start) - millis(b.start)),
				now,
				initialTimeZone: "Europe/Berlin",
				outcome,
				manage: { reschedule: "#reschedule", cancel: "#cancel" },
				locale: "en-US",
			},
			onEmit: { RequestedBooking: (booking) => Message.RequestedBooking(booking) },
		}),
})

export const example = {
	title: "Intro call",
	description: "A Berlin visitor books a New York host; the first try is taken by someone else and the page says so.",
	order: 1,
	stage: "fill",
}
