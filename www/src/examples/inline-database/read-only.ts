import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { InlineDatabase } from "../../../../src/kit/InlineDatabase.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

// A database someone can view but not change: `can: []` keeps the title fixed and hides the add
// button, while views still switch. The slot can hold any view; here, a short list of releases.

const styles = stylex.create({
	frame: { inlineSize: "100%" },
	list: { margin: 0, padding: 0, listStyle: "none", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.control },
	row: { display: "flex", justifyContent: "space-between", gap: space.md, paddingBlock: space.sm, paddingInline: space.md, fontSize: font.sm, color: color.fg },
	date: { color: color.muted },
})

const releases = [
	{ id: "r3", name: "Offline drafts", date: "Feb 18", shipped: false },
	{ id: "r2", name: "Shared templates", date: "Jan 27", shipped: true },
	{ id: "r1", name: "Faster search", date: "Jan 9", shipped: true },
]

const Message = UiSchema.TaggedEnum({ PickedView: { view: Schema.String } })

export const ReleaseLog = Html.component({
	name: "ReleaseLog",
	model: Schema.Struct({ view: Schema.String }),
	message: Message,
}).make({
	init: () => ({ view: "all" }),
	update: { PickedView: ($, { view }) => $.evolve({ view }) },
	view: (h, { view }) => {
		const shown = view === "shipped" ? releases.filter((r) => r.shipped) : releases
		return h.div.attrs(sx(styles.frame)).children(
			InlineDatabase(h, {
				props: {
					block: "releases",
					title: "Release log",
					views: [{ id: "all", label: "All releases", layout: "list" }, { id: "shipped", label: "Shipped", layout: "list" }],
					view,
					count: shown.length,
					can: [],
				},
				onEmit: {
					RequestedView: ({ view }) => Message.PickedView({ view }),
					RequestedTitle: () => undefined,
					RequestedCreate: () => undefined,
					RequestedOpen: () => undefined,
				},
				slots: {
					view: h.ul.attrs(sx(styles.list)).children(shown.map((r) =>
						h.li.key(r.id).attrs(sx(styles.row)).children(h.span.children(r.name), h.span.attrs(sx(styles.date)).children(r.date)))),
				},
			}),
		)
	},
})

export const example = { title: "Read-only", description: "With `can: []` the title can't be renamed and there's no add button; views still switch.", order: 1 }
