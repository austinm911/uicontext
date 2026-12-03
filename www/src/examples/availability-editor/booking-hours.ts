import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Availability, computeSlots, slotsByDay } from "../../../../src/schedule/Availability.ts"
import { AvailabilityEditor } from "../../../../src/schedule/AvailabilityEditor.ts"
import { millis } from "../../../../src/schedule/Events.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, radius, space } from "../../../../src/tokens.stylex.ts"
import { hours, now, today, zone } from "../_shared/schedule.ts"

// Weekdays with a lunch break, Friday afternoons off, a day off on Christmas Eve and a short New
// Year's Eve. Beside the editor, the first times a 30-minute booking would get, so each change shows
// what it does: turn Tuesday off and Tuesday's times go.

const styles = stylex.create({
	frame: { display: "grid", gridTemplateColumns: { default: "minmax(0, 1fr) 15rem", "@container (max-width: 720px)": "minmax(0, 1fr)" }, gap: space.xxl, inlineSize: "100%", containerType: "inline-size", alignItems: "start" },
	preview: { display: "grid", gap: space.sm, padding: space.lg, borderRadius: radius.lg, backgroundColor: color.raised, fontSize: font.sm },
	heading: { margin: 0, fontWeight: 600 },
	day: { margin: 0, color: color.muted, fontVariantNumeric: "tabular-nums", fontSize: font.xs },
})

const Message = UiSchema.TaggedEnum({ RequestedAvailability: { value: Availability } })

export const BookingHours = Html.component({ name: "BookingHours", model: Schema.Struct({ value: Availability }), message: Message }).make({
	init: () => ({ value: hours }),
	update: { RequestedAvailability: ($, { value }) => $.evolve({ value }) },
	view: (h, { value }) => {
		const days = [...slotsByDay(computeSlots({ availability: value, duration: 30, busy: [], now, from: today, to: "2026-12-18", zone }), zone).entries()].slice(0, 5)
		const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone })
		const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
		return h.div.attrs(sx(styles.frame)).children(
			AvailabilityEditor(h, { props: { value, now, locale: "en-US" }, onEmit: { RequestedChange: ({ value: next }) => Message.RequestedAvailability({ value: next }) } }),
			h.aside.attrs({ "aria-label": "Next open times", ...sx(styles.preview) }).children(
				h.p.attrs(sx(styles.heading)).children("Next open times"),
				days.length === 0
					? h.p.attrs(sx(styles.day)).children("None in the next ten days.")
					: days.map(([d, slots]) => h.p.key(d).attrs(sx(styles.day)).children(`${day.format(Date.parse(`${d}T00:00:00Z`))}: ${slots.slice(0, 4).map((s) => time.format(millis(s.start))).join(", ")}${slots.length > 4 ? ` +${slots.length - 4}` : ""}`)),
			),
		)
	},
})

export const example = {
	title: "Booking hours",
	description: "Ranges with a break, overrides for holidays, buffers and notice, with the open times they give.",
	order: 1,
	stage: "fill",
}
