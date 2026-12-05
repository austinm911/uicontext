import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Banner } from "../../../../src/Banner.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	app: { inlineSize: "100%", overflow: "hidden", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	bar: { display: "flex", alignItems: "center", gap: space.md, blockSize: 44, paddingInline: space.lg, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line, fontSize: font.sm, fontWeight: 600, color: color.fg },
	page: { padding: space.xl, fontSize: font.sm, color: color.muted },
})

// read-only mode during an incident: the band sits above the app's own header, edge to edge
export const IncidentBanner = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.app)).children(
		Banner(h, {
			tone: "warning",
			label: "Service status",
			title: "Editing is paused while we fix a database issue.",
			body: "You can still read everything.",
			action: { label: "Status page", href: "#status" },
		}),
		h.div.attrs(sx(styles.bar)).children("Northwind · Docs"),
		h.div.attrs(sx(styles.page)).children("Q3 launch plan"),
	)

export const example = {
	title: "Across the top of an app",
	description: "Without `inset` it's a band, edge to edge. A state that still holds has no dismiss.",
	order: 1,
	stage: "fill",
}
