import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import type { Availability } from "../../../../src/schedule/Availability.ts"
import { BookingDetails, BookingPage } from "../../../../src/schedule/Booking.ts"
import { now, zone } from "../_shared/schedule.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-data.ts"

// A host with a long name and title and a picture that never loads; a long title, description and
// address; eight lengths from 5 minutes to 8 hours; Mondays open all day in 5-minute steps (288
// times), Wednesdays one hour, the rest closed; a visitor in a zone 18 hours and 45 minutes ahead.

const Message = UiSchema.TaggedEnum({
	RequestedBooking: { request: Schema.String, start: Schema.String, end: Schema.String, duration: Schema.Int, timeZone: Schema.String, details: BookingDetails },
})

const availability: Availability = {
	timeZone: zone,
	weekly: [[], [{ start: 0, end: 1440 }], [], [{ start: 540, end: 600 }], [], [], []],
	overrides: [],
	bufferBefore: 0,
	bufferAfter: 0,
	minimumNotice: 0,
	horizonDays: 365,
}

export const BookingPageWorstCase = Html.component({
	name: "BookingPageWorstCase",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ outcome: null }),
	update: {
		RequestedBooking: ($, { request }) => $.evolve({ outcome: { _tag: "Refused", request, reason: `${germanLabel}: someone just took that time. Pick another.` } }),
	},
	view: (h, { outcome }) =>
		BookingPage(h, {
			props: {
				host: { id: "christopher", name: "Christopher Alexander Montgomery III", title: "Senior director of customer onboarding and implementation, Northwind Industries Holdings", image: "/missing/christopher.jpg", email: longEmail },
				eventType: {
					id: "long",
					title: longTitle,
					durations: [5, 15, 30, 45, 60, 90, 120, 480],
					location: "Norddeutsche Kühl- und Tiefkühllogistik GmbH, Speicherstadt Block W, Am Sandtorkai 1234, 20457 Hamburg, Germany",
					description: `${longTitle}. Bring the invoice numbers, the legal entity names exactly as registered, and anyone from finance who signs off on corrections.`,
					step: 5,
				},
				availability,
				busy: [{ start: "2026-12-14T15:00:00Z", end: "2026-12-14T16:00:00Z" }],
				now,
				initialTimeZone: "Pacific/Chatham",
				outcome,
				manage: { reschedule: "#reschedule", cancel: "#cancel" },
				locale: "en-US",
			},
			onEmit: { RequestedBooking: (booking) => Message.RequestedBooking(booking) },
		}),
})

export const example = { title: "Worst case", stage: "fill" }
