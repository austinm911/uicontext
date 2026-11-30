import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../src/Sx.ts"
import { color, font, space } from "../../src/tokens.stylex.ts"

// The frame of one gallery section, and small helpers sections share.

export const gallery = stylex.create({
	section: {
		display: "flex",
		flexDirection: "column",
		gap: space.xl,
	},
	h2: { margin: 0, fontSize: font.lg, fontWeight: 600 },
	note: { margin: 0, color: color.muted, fontSize: font.base, lineHeight: 1.55 },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.md },
	column: { display: "flex", flexDirection: "column", gap: space.md, maxWidth: 640 },
	label: { width: 72, color: color.faint, fontSize: font.sm },
})

/** A preview section with an optional note and live examples. */
export const Section = <M, C extends View.Children<M>>(
	h: Html.H<M>,
	options: { readonly title: string; readonly kit?: string; readonly note?: string | undefined; readonly children: C },
) =>
	h.section
		.attrs(sx(gallery.section))
		.children(
			h.h2.attrs(sx(gallery.h2)).children(options.title),
			h.div.attr("class", "gallery-example").children(options.children),
			options.note !== undefined && h.details.attr("class", "preview-notes").children(
				h.summary.children("How it works"),
				h.p.attrs(sx(gallery.note)).children(options.note),
			),
		)
