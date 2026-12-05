import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { describeZone, instantMillis, wallTime, formatTimeOfDay } from "../../../../src/dates/DateMath.ts"
import { sx } from "../../../../src/Sx.ts"
import { TimeZonePicker } from "../../../../src/TimeZonePicker.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// A workspace's time zone, for digests and due dates. Search by city ("lisbon"), abbreviation
// ("PST") or offset ("+5:30"); your own zone comes first.

const now = "2026-12-02T15:00:00Z"

const styles = stylex.create({
	form: { display: "grid", gap: space.md, inlineSize: "min(100%, 24rem)" },
	hint: { margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const Message = UiSchema.TaggedEnum({ PickedZone: { value: Schema.String } })

export const WorkspaceTimeZone = Html.component({
	name: "WorkspaceTimeZone",
	model: Schema.Struct({ zone: Schema.String }),
	message: Message,
}).make({
	init: () => ({ zone: "Asia/Kolkata" }),
	update: { PickedZone: ($, { value }) => $.evolve({ zone: value }) },
	view: (h, { zone }) => {
		const at = instantMillis(now) ?? 0
		const there = wallTime(at, zone)
		return h.div.attrs(sx(styles.form)).children(
			TimeZonePicker(h, {
				props: { label: "Workspace time zone", value: zone, now, localZone: "Europe/Lisbon", locale: "en-US" },
				onEmit: { RequestedChange: ({ value }) => Message.PickedZone({ value }) },
			}),
			h.p.attrs(sx(styles.hint)).children(`It's ${formatTimeOfDay(there.time, "en-US")} there now (${describeZone(zone, at, "en-US").name}). The daily digest goes out at 8:00 AM.`),
		)
	},
})

export const example = {
	title: "Workspace time zone",
	description: "Search by city, abbreviation or offset. The reader's own zone comes first.",
	order: 1,
}
