import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { formatDate, formatTimeOfDay } from "../../../../src/dates/DateMath.ts"
import { DateTimePicker } from "../../../../src/DateTimePicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

// Booking a call with an advisor in New York, from Berlin. The slot is in the advisor's zone on
// weekdays; change the zone to book in your own, and the note gives the time on the other side.

const now = "2026-12-02T15:00:00Z"

const styles = stylex.create({
	card: { display: "grid", gap: space.lg, inlineSize: "min(100%, 30rem)" },
	who: { display: "flex", alignItems: "center", gap: space.md },
	avatar: { display: "grid", placeItems: "center", flexShrink: 0, inlineSize: 36, blockSize: 36, borderRadius: corner.pill, backgroundColor: color.selected, fontSize: font.sm, fontWeight: 600 },
	name: { margin: 0, fontWeight: 600, fontSize: font.base },
	role: { margin: 0, fontSize: font.sm, color: color.muted },
	summary: { margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" },
})

const Message = UiSchema.TaggedEnum({
	PickedSlot: { value: Schema.NullOr(Schema.String), timeZone: Schema.String, instant: Schema.NullOr(Schema.String) },
})

export const BookingSlot = Html.component({
	name: "BookingSlot",
	model: Schema.Struct({ slot: Schema.NullOr(Schema.String), zone: Schema.String, instant: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ slot: "2026-12-04T10:30", zone: "America/New_York", instant: "2026-12-04T15:30:00.000Z" }),
	update: { PickedSlot: ($, { value, timeZone, instant }) => $.evolve({ slot: value, zone: timeZone, instant }) },
	view: (h, { slot, zone, instant }) =>
		h.div.attrs(sx(styles.card)).children(
			h.div.attrs(sx(styles.who)).children(
				h.span.attrs({ "aria-hidden": "true", ...sx(styles.avatar) }).children("RT"),
				h.div.children(h.p.attrs(sx(styles.name)).children("Rosa Tanaka"), h.p.attrs(sx(styles.role)).children("Onboarding advisor · 30 minutes")),
			),
			DateTimePicker(h, {
				props: {
					label: "Call",
					hideLabel: true,
					value: slot,
					timeZone: zone,
					now,
					localZone: "Europe/Berlin",
					locale: "en-US",
					zonePicker: true,
					step: 30,
					min: "2026-12-03",
					max: "2027-02-26",
					unavailable: { weekdays: [0, 6], dates: ["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"] },
				},
				onEmit: { RequestedChange: (picked) => Message.PickedSlot(picked) },
			}),
			h.p.attrs(sx(styles.summary)).children(
				slot === null
					? "Pick a day and a time."
					: `${formatDate(slot.slice(0, 10), "en-US", { weekday: "long", month: "long", day: "numeric" })} at ${formatTimeOfDay(slot.slice(11), "en-US")} (${zone.replaceAll("_", " ")}). Stored as ${instant ?? "—"}.`,
			),
		),
})

export const example = {
	title: "Booking slot with time zone",
	description: "Weekdays only, holidays off. The note gives the time in the reader's zone, and the app stores the instant.",
	order: 1,
}
