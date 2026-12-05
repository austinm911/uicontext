import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { InlineDatabase } from "../../../../src/kit/InlineDatabase.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

// A narrow column of a support handbook with six saved views: below 520px the views fold into one
// menu, so none hides off the edge. While a view loads, the last one stays, dimmed; "Escalated" has
// no tickets, so it says so and offers to add one.

const styles = stylex.create({
	frame: { inlineSize: "min(26rem, 100%)" },
	list: { margin: 0, padding: 0, listStyle: "none", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.control },
	row: { display: "flex", justifyContent: "space-between", gap: space.md, paddingBlock: space.sm, paddingInline: space.md, fontSize: font.sm, color: color.fg },
	meta: { color: color.muted, flexShrink: 0 },
})

const tickets = [
	{ id: "t1", title: "Invoice shows the wrong tax rate", owner: "Priya", view: ["open", "mine", "billing"] },
	{ id: "t2", title: "Can't reset password from the app", owner: "Marco", view: ["open", "accounts"] },
	{ id: "t3", title: "Export stops at 10,000 rows", owner: "Priya", view: ["open", "mine"] },
	{ id: "t4", title: "Refund for a duplicate charge", owner: "Lena", view: ["billing", "closed"] },
]

const views = [
	{ id: "open", label: "Open", layout: "list" },
	{ id: "mine", label: "Assigned to me", layout: "list" },
	{ id: "billing", label: "Billing", layout: "table" },
	{ id: "accounts", label: "Accounts", layout: "table" },
	{ id: "escalated", label: "Escalated", layout: "board" },
	{ id: "closed", label: "Closed this week", layout: "list" },
] as const

const Message = UiSchema.TaggedEnum({ PickedView: { view: Schema.String }, LoadedView: { view: Schema.String } })

// stands in for the server: a view's records arrive after a moment
const LoadView = Command.make("Example.LoadView", { args: { view: Schema.String } }, ({ view }) =>
	Effect.sleep("700 millis").pipe(Effect.as(Message.LoadedView({ view }))),
)

export const SupportQueue = Html.component({
	name: "SupportQueue",
	model: Schema.Struct({ view: Schema.String, loaded: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ view: "open", loaded: "open" }),
	update: {
		PickedView: ($, { view }) => $.evolve({ view }).run(LoadView.make({ view })),
		// a late answer for a view the person already left changes nothing
		LoadedView: ($, { view }) => (view === $.model.view ? $.evolve({ loaded: view }) : $.model),
	},
	view: (h, { view, loaded }) => {
		const loading = loaded !== view
		const shown = tickets.filter((t) => t.view.includes(view))
		return h.div.attrs(sx(styles.frame)).children(
			InlineDatabase(h, {
				props: {
					block: "support-queue",
					title: "Support queue",
					views,
					view,
					...(loading ? {} : { count: shown.length }),
					loading,
					empty: "Nothing escalated. Tickets an agent hands up show here.",
					create: "New ticket",
				},
				onEmit: {
					RequestedView: ({ view }) => Message.PickedView({ view }),
					RequestedTitle: () => undefined,
					RequestedCreate: () => undefined,
					RequestedOpen: () => undefined,
				},
				slots: {
					view: h.ul.attrs(sx(styles.list)).children(
						(loading ? tickets.filter((t) => loaded !== null && t.view.includes(loaded)) : shown).map((t) =>
							h.li.key(t.id).attrs(sx(styles.row)).children(h.span.children(t.title), h.span.attrs(sx(styles.meta)).children(t.owner)),
						),
					),
				},
			}),
		)
	},
})

export const example = {
	title: "Many views, loading and empty",
	description: "In a narrow column the views fold into a menu. `loading` marks the view while its records arrive, and `empty` speaks for a view with none.",
	order: 2,
}
