import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Nav, type NavItem, type NavSection } from "../../../../src/kit/Nav.ts"
import { sx } from "../../../../src/Sx.ts"
import { choice, color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, justifyItems: "start" },
	// a sidebar's width, on the app's background
	sidebar: {
		inlineSize: "min(100%, 260px)",
		paddingBlock: space.md,
		borderRadius: corner.card,
		backgroundColor: color.app,
		boxShadow: `inset 0 0 0 1px ${color.line}`,
	},
	note: { margin: 0, minBlockSize: "1.4em", fontSize: font.sm, color: color.muted },
})

const team = (id: string, label: string, hue: string, extra: Partial<NavItem> = {}): NavItem => ({
	id,
	label,
	href: `#${id}`,
	glyph: { _tag: "Swatch", color: hue },
	...extra,
})

// pages nest as deep as people make them: Handbook › Engineering › On-call › Runbooks › Database failover
const pages: ReadonlyArray<NavItem> = [
	{ id: "handbook", label: "Handbook", href: "#handbook", movable: true, accepts: true },
	{ id: "eng", label: "Engineering", href: "#eng", parent: "handbook", movable: true, accepts: true },
	{ id: "oncall", label: "On-call", href: "#oncall", parent: "eng", movable: true, accepts: true },
	{ id: "runbooks", label: "Runbooks", href: "#runbooks", parent: "oncall", movable: true, accepts: true },
	{ id: "failover", label: "Database failover", href: "#failover", parent: "runbooks", movable: true, accepts: true },
	{ id: "rotation", label: "Rotation schedule", href: "#rotation", parent: "oncall", movable: true, accepts: true },
	{ id: "notes", label: "Meeting notes", href: "#notes", movable: true, accepts: true },
	{ id: "roadmap", label: "Roadmap 2027", href: "#roadmap", movable: true, accepts: true },
]

const Message = UiSchema.TaggedEnum({
	RequestedOpenItem: { id: Schema.String },
	RequestedMoveItem: { id: Schema.String, into: Schema.NullOr(Schema.String), before: Schema.optional(Schema.NullOr(Schema.String)) },
	RequestedItemAction: { id: Schema.String, action: Schema.String },
	RequestedAddPage: {},
})

const Placement = Schema.Struct({ id: Schema.String, parent: Schema.NullOr(Schema.String) })

export const WorkspaceSidebar = Html.component({
	name: "WorkspaceSidebar",
	// where each page sits, in order: the app's data, which the tree shows and moves ask to change
	model: Schema.Struct({ current: Schema.String, pages: Schema.Array(Placement), note: Schema.String }),
	message: Message,
}).make({
	init: () => ({
		current: "issues",
		pages: pages.map((p) => ({ id: p.id, parent: p.parent ?? null })),
		note: "Alt+arrows move a page; drag one onto another to nest it.",
	}),
	update: {
		RequestedOpenItem: ($, { id }) => $.evolve({ current: id }),
		RequestedMoveItem: ($, { id, into, before }) => {
			const moved = { id, parent: into }
			const rest = $.model.pages.filter((p) => p.id !== id)
			// no `before`: it keeps its place in the order and only changes parent
			const at = before === null ? -1 : rest.findIndex((p) => p.id === before)
			const next = before === undefined
				? $.model.pages.map((p) => (p.id === id ? moved : p))
				: at === -1 ? [...rest, moved] : [...rest.slice(0, at), moved, ...rest.slice(at)]
			const name = pages.find((p) => p.id === id)?.label ?? id
			const label = (page: string) => pages.find((p) => p.id === page)?.label ?? page
			const where = before === undefined
				? into === null ? "to the top level" : `into ${label(into)}`
				: before === null ? "to the end" : `before ${label(before)}`
			return $.evolve({ pages: next, note: `Moved ${name} ${where}.` })
		},
		RequestedItemAction: ($, { id, action }) =>
			$.evolve({ note: `${action === "rename" ? "Rename" : "Move to trash"}: ${pages.find((p) => p.id === id)?.label ?? id}` }),
		RequestedAddPage: ($) => $.evolve({ note: "The app would create a page here." }),
	},
	view: (h, model) => {
		const byId = new Map(pages.map((p) => [p.id, p]))
		const pageItems = model.pages.flatMap((placement) => {
			const page = byId.get(placement.id)
			if (page === undefined) return []
			const { parent: _, ...rest } = page
			return [{
				...rest,
				...(placement.parent === null ? {} : { parent: placement.parent }),
				actions: [
					{ id: "rename", label: "Rename" },
					{ id: "trash", label: "Move to trash", consequential: true },
				],
			}]
		})
		const sections: ReadonlyArray<NavSection> = [
			{
				id: "top",
				items: [
					{ id: "inbox", label: "Inbox", href: "#inbox", count: 4, countLabel: "unread", attention: true },
					{ id: "my-issues", label: "My issues", href: "#my-issues" },
				],
			},
			{
				id: "teams",
				title: "Your teams",
				items: [
					team("engineering", "Engineering", choice.indigo),
					{ id: "issues", label: "Issues", href: "#issues", parent: "engineering", count: 12 },
					{ id: "cycles", label: "Cycles", href: "#cycles", parent: "engineering" },
					team("design", "Design", choice.orange, { badge: "Private" }),
					team("operations", "Operations", choice.gray, { badge: "Archived", muted: true }),
				],
			},
			{ id: "pages", title: "Pages", reorderable: true, accepts: true, add: "New page", items: pageItems },
		]
		return h.div.attrs(sx(styles.stack)).children(
			h.div.attrs(sx(styles.sidebar)).children(
				Nav(h, {
					props: { label: "Workspace", sections, current: model.current, expanded: ["handbook", "eng", "oncall", "runbooks"], agentId: "nav-demo" },
					onEmit: {
						RequestedOpen: ({ id }) => Message.RequestedOpenItem({ id }),
						RequestedAction: ({ id, action }) => Message.RequestedItemAction({ id, action }),
						RequestedMove: ({ id, into, before }) => Message.RequestedMoveItem({ id, into, before }),
						RequestedAdd: () => Message.RequestedAddPage(),
						RequestedExpand: () => undefined,
						RequestedCollapse: () => undefined,
					},
				}),
			),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(model.note),
		)
	},
})

export const example = { title: "A workspace sidebar" }
