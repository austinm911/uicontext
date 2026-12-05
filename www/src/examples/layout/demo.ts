import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AppFrame, Crumbs, NavItem, NavSection, Page } from "../../../../src/Layout.ts"
import { EmptyState } from "../../../../src/kit/States.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ frame: { inlineSize: "100%", blockSize: 360 } })

// a whole small app: a sidebar of links, and a page with its header bar and body
export const SmallApp = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		AppFrame(h, {
			sidebar: [
				NavSection(h, {
					children: [
						NavItem(h, { href: "#inbox", label: "Inbox", icon: "✉", active: false }),
						NavItem(h, { href: "#projects", label: "Projects", icon: "▦", active: true }),
					],
				}),
				NavSection(h, {
					title: "Teams",
					children: [NavItem(h, { href: "#design", label: "Design", icon: "◐", active: false })],
				}),
			],
			page: [
				Page(h, {
					header: Crumbs(h, ["Northwind Freight", "Projects"]),
					body: [EmptyState(h, { title: "No projects yet", hint: "Projects you create or join show here.", variant: "compact" })],
				}),
			],
		}),
	)

export const example = { title: "A small app", stage: "fill", uses: "states" }
