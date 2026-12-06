import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Avatar } from "../../../../src/Glyph.ts"
import { TabBar, WorkspaceRail, type RailPlace, type RailWorkspace } from "../../../../src/WorkspaceRail.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra } from "../_shared/worst-case.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: space.xl },
	rail: { blockSize: 420, inlineSize: "fit-content", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
	tabs: { inlineSize: "min(100%, 20rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

// more workspaces than fit, marks in emoji, Chinese and Arabic, a three-letter mark cut to two
const workspaces: ReadonlyArray<RailWorkspace> = [
	{ id: "nw", name: "Northwind Industries Holdings — Customer Escalations (EMEA)", href: "#nw", mark: "NIH" },
	{ id: "zh", name: "王秀英的团队", href: "#zh", mark: "王", count: 1_284 },
	{ id: "ar", name: "فريق التسويق", href: "#ar", mark: "ف", count: 1 },
	{ id: "fox", name: "🦊 Fox Studio", href: "#fox", mark: "🦊", unread: true },
	{ id: "j", name: "J", href: "#j", mark: "J" },
	...Array.from({ length: 8 }, (_, i): RailWorkspace => ({ id: `w${i}`, name: `Acme Client ${i + 1}`, href: `#w${i}`, mark: `A${i + 1}` })),
]

// long German names, 99+ on a count of 10,000, a count beside a dot
const places: ReadonlyArray<RailPlace> = [
	{ id: "home", label: "Startseite", href: "#home", icon: "home" },
	{ id: "dms", label: "Direktnachrichten", href: "#dms", icon: "dms", count: 10_000 },
	{ id: "activity", label: "Benachrichtigungen", href: "#activity", icon: "activity", count: 1, unread: true },
	{ id: "saved", label: "Gespeicherte Elemente", href: "#saved", icon: "saved", unread: true },
	{ id: "you", label: "Ich", href: "#you", icon: "you" },
]

// thirteen workspaces in a rail too short for them, German place names, 99+ and 1,284, and the same
// places as a phone's tab bar at 320px
export const WorkspaceRailWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		h.div.key("rail").attrs(sx(styles.rail)).children(WorkspaceRail(h, {
			label: "Workspaces and places",
			workspaces,
			workspace: "nw",
			places: places.slice(0, 4),
			current: "dms",
			footer: Avatar(h, { id: aleksandra.id, name: aleksandra.name }, 32),
		})),
		h.div.key("tabs").attrs(sx(styles.tabs)).children(TabBar(h, { label: "Bereiche", places, current: "activity" })),
	)

export const example = { title: "Worst case", uses: "glyphs" }
