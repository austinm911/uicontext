import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Avatar } from "../../../../src/Glyph.ts"
import { WorkspaceRail } from "../../../../src/kit/WorkspaceRail.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { blockSize: 420, inlineSize: "fit-content", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

// Two workspaces, then the app's places: a number only for DMs, a dot for activity that isn't for you
export const ChatRail = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(WorkspaceRail(h, {
		label: "Workspaces and places",
		workspaces: [
			{ id: "northwind", name: "Northwind Labs", href: "#northwind", mark: "NL" },
			{ id: "brava", name: "Studio Brava", href: "#brava", mark: "SB", count: 2 },
		],
		workspace: "northwind",
		places: [
			{ id: "home", label: "Home", href: "#home", icon: "home" },
			{ id: "dms", label: "DMs", href: "#dms", icon: "dms", count: 3 },
			{ id: "activity", label: "Activity", href: "#activity", icon: "activity", unread: true },
			{ id: "saved", label: "Saved", href: "#saved", icon: "saved" },
		],
		current: "home",
		footer: Avatar(h, { id: "maya", name: "Maya Chen" }, 32),
	}))

export const example = { title: "Workspace rail", uses: "glyph" }
