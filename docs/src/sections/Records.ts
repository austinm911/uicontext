import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { buttonStyle } from "../../../src/Button.ts"
import { Calendar, shiftMonth } from "../../../src/kit/Calendar.ts"
import { Gallery } from "../../../src/kit/Gallery.ts"
import { sx } from "../../../src/Sx.ts"
import { color, radius, space } from "../../../src/tokens.stylex.ts"
import { gallery, Section } from "../Section.ts"
import { sampleItems, sampleProperties } from "./List.ts"

// K-GALLERY and K-CALENDAR: the same records as cards and on a month, by their Due date. The month
// is the page's (an app keeps it in the URL and passes links); here two buttons move it, and an
// agent's ChoseMonth asks the page the same way.

const Message = UiSchema.TaggedEnum({
	Opened: { item: Schema.String },
	Moved: { month: Schema.String },
})

const styles = stylex.create({
	frame: {
		display: "flex",
		flexDirection: "column",
		maxHeight: 520,
		overflow: "auto",
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.app,
	},
	bar: { display: "flex", alignItems: "center", gap: space.sm },
	status: { color: color.muted },
})

const items = sampleItems(12)
// the calendar shows December 2026 at first; a few records sit in January
const dated = items.map((item, i) => (i >= 10 ? { ...item, values: { ...item.values, due: `2027-01-0${i - 7}` } } : item))

export const RecordsSection = Html.component({
	name: "RecordsSection",
	model: Schema.Struct({ month: Schema.String, opened: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ month: "2026-12", opened: null }),
	update: {
		Opened: ($, { item }) => $.evolve({ opened: item }),
		Moved: ($, { month }) => $.evolve({ month }),
	},
	view: (h, model) =>
		Section(h, {
			title: "Gallery and calendar",
			kit: "K-GALLERY · K-CALENDAR",
			note: "Records as cards (a native list of links, the first fields shown) and on a month by a date field (a native table: Intl weekday names, today marked, a week start). A record without a link asks to open it. Agents read the cards and the month's records, open one, and ask for another month.",
			children: [
				h.div.attrs(sx(gallery.column)).children(
					h.div.attrs(sx(styles.frame)).children(
						Gallery(h, {
							key: "gallery",
							props: { label: "Issues", items: dated.slice(0, 8), properties: sampleProperties, fields: 3, agentId: "gallery-cards" },
							onEmit: { RequestedOpen: ({ item }) => Message.Opened({ item }) },
						}),
					),
					h.div.attrs(sx(styles.bar)).children(
						h.button
							.attrs({ type: "button", ...sx(...buttonStyle({ size: "sm" })) })
							.on("click", Message.Moved({ month: shiftMonth(model.month, -1) }))
							.children("← Previous month"),
						h.button
							.attrs({ type: "button", ...sx(...buttonStyle({ size: "sm" })) })
							.on("click", Message.Moved({ month: shiftMonth(model.month, 1) }))
							.children("Next month →"),
						h.span.attrs({ role: "status", ...sx(styles.status) }).children(model.opened === null ? "" : `Opened ${model.opened}`),
					),
					h.div.attrs(sx(styles.frame)).children(
						Calendar(h, {
							key: "calendar",
							props: {
								label: "Issues",
								items: dated.map((item, i) => (i === 3 ? { ...item, href: undefined } : item)),
								properties: sampleProperties,
								month: model.month,
								today: "2026-12-03",
								agentId: "gallery-calendar",
							},
							onEmit: {
								RequestedOpen: ({ item }) => Message.Opened({ item }),
								RequestedMonth: ({ month }) => Message.Moved({ month }),
							},
						}),
					),
				),
			],
		}),
})

/** What agents may do in this section: collected into the docs' allow list (agent.config.ts). */
