import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ChannelSidebar, type SidebarRow, type SidebarSection } from "../../../../src/ChannelSidebar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { bot, christopher, germanLabel, j, worstActors, xiuying } from "../_shared/worst-case.ts"

const styles = stylex.create({
	frame: {
		inlineSize: "min(100%, 17rem)",
		blockSize: 520,
		overflowY: "auto",
		overscrollBehavior: "contain",
		padding: space.sm,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.raised,
	},
})

const people = worstActors.map((a) => ({ id: a.id, name: a.name }))

// 300 quiet channels, so the list scrolls a long way
const many = Array.from({ length: 300 }, (_, i): SidebarRow => ({ id: `team-${i}`, name: `team-${String(i + 1).padStart(3, "0")}`, kind: "public", href: `#team-${i}` }))

const sections: ReadonlyArray<SidebarSection> = [
	{ id: "starred", label: germanLabel, rows: [
		{ id: "long", name: "customer-escalations-northwind-industries-holdings-emea-2026", kind: "private", href: "#long", unread: true, mentions: 1_284, live: 99, draft: true },
	] },
	{ id: "empty", label: "Nothing here yet", rows: [] },
	{ id: "channels", label: "Channels", rows: [
		{ id: "ar", name: "فريق-التسويق", kind: "public", href: "#ar", unread: true },
		{ id: "zh", name: "产品发布", kind: "public", href: "#zh", unread: true, mentions: 1 },
		{ id: "muted", name: "random", kind: "public", href: "#muted", unread: true, muted: true, mentions: 3 },
		{ id: "x", name: "x", kind: "public", href: "#x" },
		...many,
	] },
	{ id: "dms", label: "Direct messages", rows: [
		{ id: "dm-chris", name: christopher.name, kind: "dm", href: "#dm-chris", presence: "dnd", status: "🏖️", unread: true, mentions: 10_000 },
		{ id: "dm-j", name: j.name, kind: "dm", href: "#dm-j", presence: "offline" },
		{ id: "dm-xiuying", name: xiuying.name, kind: "dm", href: "#dm-xiuying", presence: "away" },
		{ id: "group", name: people.map((p) => p.name).join(", "), kind: "group", href: "#group", people, unread: true, mentions: 2 },
	] },
	{ id: "apps", label: "Apps", rows: [{ id: "relay", name: bot.name, kind: "app", href: "#relay", unread: true }] },
]

// a channel name of 60 characters with nowhere to break, 1,284 mentions with a draft and a call of 99,
// a German section name, an empty section, Arabic and Chinese channels, a group DM of nine and 300
// channels after them
export const ChannelSidebarWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(ChannelSidebar(h, {
		props: { label: "Conversations", sections, current: "long", agentId: "channel-sidebar:worst" },
	}))

export const example = { title: "Worst case" }
