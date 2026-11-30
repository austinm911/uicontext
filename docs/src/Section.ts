import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../src/Sx.ts"
import { color, font, radius, space } from "../../src/tokens.stylex.ts"

// The frame of one gallery section, and small helpers sections share.

export const gallery = stylex.create({
	section: {
		display: "flex",
		flexDirection: "column",
		gap: space.lg,
		padding: space.xl,
		borderRadius: radius.xl,
		backgroundColor: color.panel,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
	},
	h2: { margin: 0, fontSize: font.base, fontWeight: 600 },
	note: { margin: 0, color: color.muted, lineHeight: 1.5 },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.md },
	column: { display: "flex", flexDirection: "column", gap: space.md, maxWidth: 640 },
	label: { width: 72, color: color.faint, fontSize: font.sm },
})

/** One component's section: its name, its kit ID, what it is, and its examples. */
export const Section = <M, C extends View.Children<M>>(
	h: Html.H<M>,
	options: { readonly title: string; readonly kit?: string; readonly note?: string; readonly children: C },
) =>
	h.section
		.attrs(sx(gallery.section))
		.children(
		h.h2.attrs(sx(gallery.h2)).children(options.title),
			options.note !== undefined && h.p.attrs(sx(gallery.note)).children(options.note),
			options.children,
		)
