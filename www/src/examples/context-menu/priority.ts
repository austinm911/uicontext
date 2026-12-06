import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ContextMenu, contextMenuClosed, ContextMenuState } from "../../../../src/ContextMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	column: { display: "grid", gap: space.sm, inlineSize: "min(100%, 18rem)" },
	card: {
		display: "grid",
		gap: space.xs,
		padding: space.md,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		cursor: "default",
	},
	key: { fontSize: font.xs, color: color.muted, fontVariantNumeric: "tabular-nums" },
	title: { fontSize: font.base, overflowWrap: "anywhere" },
	priority: { fontSize: font.sm, color: color.muted },
})

const priorities = [
	{ value: "urgent", label: "Urgent" },
	{ value: "high", label: "High" },
	{ value: "medium", label: "Medium" },
	{ value: "low", label: "Low" },
]

const Issue = Schema.Struct({ id: Schema.String, title: Schema.String, priority: Schema.String })

const Message = UiSchema.TaggedEnum({
	ChangedMenu: { menu: ContextMenuState },
	PickedPriority: { issue: Schema.NullOr(Schema.String), priority: Schema.String },
})

// cards on a board: right-click one to change its priority without opening it
export const BoardCards = Html.component({
	name: "BoardCards",
	model: Schema.Struct({ menu: ContextMenuState, issues: Schema.Array(Issue) }),
	message: Message,
}).make({
	init: () => ({
		menu: contextMenuClosed,
		issues: [
			{ id: "ENG-142", title: "Checkout fails when the coupon field has a trailing space", priority: "urgent" },
			{ id: "ENG-139", title: "Export invoices as CSV", priority: "medium" },
			{ id: "ENG-131", title: "Dark mode for the billing portal", priority: "low" },
		],
	}),
	update: {
		ChangedMenu: ($, { menu }) => $.evolve({ menu }),
		PickedPriority: ($, { issue, priority }) => $.evolve({ issues: (list) => list.map((i) => (i.id === issue ? { ...i, priority } : i)) }),
	},
	view: (h, model) => {
		const target = model.issues.find((i) => i.id === model.menu.target)
		return ContextMenu(h, {
			state: model.menu,
			onStateChange: (menu) => Message.ChangedMenu({ menu }),
			entries: [
				{ _tag: "Radio", group: "priority", label: "Priority", value: target?.priority ?? null, options: priorities },
			],
			onSelect: (event, issue) => (event._tag === "RequestedPickRadio" ? Message.PickedPriority({ issue, priority: event.value }) : undefined),
			view: (area) =>
				h.div.attrs({ role: "list", "aria-label": "In progress", ...sx(styles.column) }).children(
					model.issues.map((issue) =>
						area(h.div.key(issue.id).attrs({ role: "listitem", "aria-label": `${issue.id} ${issue.title}` }), issue.id, styles.card).children(
							h.span.attrs(sx(styles.key)).children(issue.id),
							h.span.attrs(sx(styles.title)).children(issue.title),
							h.span.attrs(sx(styles.priority)).children(priorities.find((p) => p.value === issue.priority)?.label ?? ""),
						)),
				),
		})
	},
})

export const example = {
	title: "One choice in a group",
	description: "Radio items set a value and leave the menu open, so you see the change.",
	order: 1,
}
