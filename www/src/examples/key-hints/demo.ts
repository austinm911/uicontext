import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { KeyHints } from "../../../../src/KeyHints.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	palette: { inlineSize: "min(100%, 32rem)", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.popover, backgroundColor: color.panel, overflow: "hidden" },
	search: { paddingBlock: space.md, paddingInline: space.md, fontSize: font.base, color: color.muted, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	list: { display: "grid", margin: 0, padding: space.xs, listStyle: "none", fontSize: font.sm },
	item: { paddingBlock: space.sm, paddingInline: space.sm, borderRadius: corner.control },
	active: { backgroundColor: color.selected },
})

// the foot of a command palette: what the keys do while it's open
export const PaletteFooter = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.palette)).children(
		h.div.attrs({ "aria-hidden": "true", ...sx(styles.search) }).children("Search issues, projects and people…"),
		h.ul.attrs({ "aria-label": "Recent", ...sx(styles.list) }).children(
			h.li.attrs(sx(styles.item, styles.active)).children("ENG-2140 Exports fail for large workspaces"),
			h.li.attrs(sx(styles.item)).children("Q1 onboarding revamp"),
			h.li.attrs(sx(styles.item)).children("Priya Raman"),
		),
		KeyHints(h, {
			variant: "bar",
			touch: true,
			hints: [
				{ keys: ["up", "down"], label: "Move" },
				{ keys: "enter", label: "Open" },
				{ keys: "mod+enter", label: "Open in new tab" },
				{ keys: "esc", label: "Close" },
			],
		}),
	)

export const example = { title: "Under a command palette" }
