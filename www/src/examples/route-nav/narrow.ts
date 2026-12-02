import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { RouteNav } from "../../../../src/kit/RouteNav.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 18rem)" } })

export const ProjectNav = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		RouteNav(h, {
			label: "Project",
			current: "updates",
			items: [
				{ id: "overview", label: "Overview", href: "#overview", glyph: "◎" },
				{ id: "issues", label: "Issues", href: "#issues", glyph: "◇" },
				{ id: "cycles", label: "Cycles", href: "#cycles", glyph: "↻" },
				{ id: "docs", label: "Documents", href: "#docs", glyph: "▤" },
				{ id: "updates", label: "Updates", href: "#updates", glyph: "✎" },
			],
		}),
	)

export const example = {
	title: "Narrower than its links",
	description: "The row scrolls sideways instead of wrapping, and the current page scrolls into view.",
	order: 1,
}
