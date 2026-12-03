import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import type { Availability } from "../../../../src/schedule/Availability.ts"
import { BookingDetails, BookingPage } from "../../../../src/schedule/Booking.ts"

const Message = UiSchema.TaggedEnum({
	RequestedBooking: { request: Schema.String, start: Schema.String, end: Schema.String, timeZone: Schema.String, details: BookingDetails },
})

// book on the server, then answer with `outcome`: Accepted shows the confirmation, Refused says why
export const Book = (h: Html.H<typeof Message.Type>, availability: Availability, busy: ReadonlyArray<{ start: string; end: string }>, now: string, outcome: Outcome | null) =>
	BookingPage(h, {
		props: {
			host: { id: "rosa", name: "Rosa Tanaka", email: "rosa@example.com" },
			eventType: { id: "intro", title: "Intro call", durations: [30, 15], location: "Video call" },
			availability,
			busy,
			now,
			outcome,
		},
		onEmit: { RequestedBooking: ({ request, start, end, timeZone, details }) => Message.RequestedBooking({ request, start, end, timeZone, details }) },
	})
