import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Nav, type NavItem, type NavSection } from "../../../../src/Nav.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { choice, color, corner, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	sidebar: { inlineSize: "min(100%, 240px)", paddingBlock: space.md, borderRadius: corner.card, backgroundColor: color.app, boxShadow: `inset 0 0 0 1px ${color.line}` },
})

// at a sidebar's width: a long page title, a URL and a German compound with nowhere to break, "x",
// Arabic and Chinese names, emoji, counts of 1 and 1,284, a long badge, a page eight levels deep,
// children still loading, an empty section, and a channel list of 200
const deep = Array.from({ length: 8 }, (_, i): NavItem => ({
	id: `level-${i + 1}`,
	label: i === 7 ? longTitle : `Level ${i + 1}`,
	href: `#level-${i + 1}`,
	...(i === 0 ? {} : { parent: `level-${i}` }),
}))

const sections: ReadonlyArray<NavSection> = [
	{
		id: "top",
		items: [
			{ id: "inbox", label: "Inbox", href: "#inbox", count: 1284, countLabel: "unread", attention: true },
			{ id: "mine", label: "My issues", href: "#mine", count: 1 },
		],
	},
	{
		id: "teams",
		title: "Northwind Industries Holdings teams",
		add: "New team",
		items: [
			{ id: "de", label: germanLabel, href: "#de", glyph: { _tag: "Swatch", color: choice.indigo }, badge: "Gastzugang" },
			{ id: "x", label: "x", href: "#x", glyph: { _tag: "Swatch", color: choice.orange } },
			{ id: "ar", label: "فريق العمليات الإقليمي", href: "#ar", glyph: { _tag: "Swatch", color: choice.gray } },
			{ id: "zh", label: "王秀英的团队 🦊", href: "#zh", hasChildren: true, loading: true },
			{ id: "url", label: longUrl, href: "#url", muted: true, badge: "Archived" },
		],
	},
	{ id: "pages", title: "Pages", items: deep },
	{ id: "favorites", title: "Favorites", items: [], empty: "Star a page to keep it here." },
	{
		id: "channels",
		title: "Channels",
		items: Array.from({ length: 200 }, (_, i) => ({ id: `channel-${i + 1}`, label: `# support-region-${i + 1}`, href: `#channel-${i + 1}`, ...(i % 17 === 0 ? { count: 99 + i } : {}) })),
	},
]

const Message = UiSchema.TaggedEnum({ RequestedOpenItem: { id: Schema.String } })

export const SidebarWorstCase = Html.component({
	name: "SidebarWorstCase",
	model: Schema.Struct({ current: Schema.String }),
	message: Message,
}).make({
	init: () => ({ current: "level-8" }),
	update: { RequestedOpenItem: ($, { id }) => $.evolve({ current: id }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.sidebar)).children(
			Nav(h, {
				props: { label: "Workspace", sections, current: model.current, expanded: ["zh"], agentId: "nav-worst" },
				onEmit: only({ RequestedOpen: ({ id }) => Message.RequestedOpenItem({ id }) }),
			}),
		),
})

export const example = { title: "Worst case" }
