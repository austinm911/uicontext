import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { BookingPage } from "../../../../src/schedule/Booking.ts"
import { hours } from "../_shared/schedule.ts"

// March 2027 for a London visitor booking a New York host. New York's clocks go forward on March
// 14 and London's on March 28, so for two weeks the cities are four hours apart instead of five: a
// 9:00 start in New York is 14:00 in London on March 8, 13:00 on March 15, and 14:00 again on the 29th.

export const ClockChange = Html.component({ name: "ClockChange", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: {},
	view: (h) =>
		BookingPage(h, {
			props: {
				host: { id: "maya", name: "Maya Okafor", title: "Head of product" },
				eventType: { id: "demo", title: "Product demo", durations: [45], location: "Video call", step: 60 },
				availability: { ...hours, overrides: [], minimumNotice: 0, horizonDays: 90 },
				busy: [],
				now: "2027-03-01T12:00:00.000Z",
				initialTimeZone: "Europe/London",
				locale: "en-GB",
			},
			onEmit: { RequestedBooking: () => undefined },
		}),
})

export const example = {
	title: "Across a clock change",
	description: "The weeks New York and London change their clocks on different days: the times move an hour and back.",
	order: 2,
	stage: "fill",
}
