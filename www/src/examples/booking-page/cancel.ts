import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { BookingCancel } from "../../../../src/schedule/Booking.ts"

// The page a confirmation's cancel link opens: the booking, a reason the host sees, and the button.

const Message = UiSchema.TaggedEnum({ RequestedCancel: { request: Schema.String, reason: Schema.String } })

export const CancelBooking = Html.component({ name: "CancelBooking", model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }), message: Message }).make({
	init: () => ({ outcome: null }),
	update: { RequestedCancel: ($, { request }) => $.evolve({ outcome: { _tag: "Accepted", request } }) },
	view: (h, { outcome }) =>
		BookingCancel(h, {
			props: {
				host: { id: "maya", name: "Maya Okafor" },
				title: "Intro call",
				start: "2026-12-10T15:00:00.000Z",
				end: "2026-12-10T15:30:00.000Z",
				timeZone: "Europe/Lisbon",
				outcome,
				bookAgain: "#book",
				locale: "en-US",
			},
			onEmit: { RequestedCancel: (c) => Message.RequestedCancel(c) },
		}),
})

export const example = {
	title: "Cancel a booking",
	description: "What a cancel link opens, before and after.",
	order: 3,
}
