import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { RouteNav } from "../../../../src/RouteNav.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	bar: { inlineSize: "min(100%, 40rem)", paddingBlockEnd: space.md, borderBlockEndWidth: 1, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
})

// real links: the app's router follows them, and the current page is marked for screen readers
export const WorkspaceSettingsNav = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.bar)).children(
		RouteNav(h, {
			label: "Workspace settings",
			current: "members",
			items: [
				{ id: "general", label: "General", href: "#general" },
				{ id: "members", label: "Members", href: "#members" },
				{ id: "billing", label: "Billing", href: "#billing" },
				{ id: "connections", label: "Connections", href: "#connections" },
				{ id: "security", label: "Security", href: "#security" },
				{ id: "audit", label: "Audit log", href: "#audit" },
			],
		}),
	)

export const example = { title: "Settings sections" }
