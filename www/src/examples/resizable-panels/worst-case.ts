import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Resizable } from "../../../../src/Resizable.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	frame: { inlineSize: "100%", blockSize: 320, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel, overflow: "hidden" },
	pane: { display: "grid", gap: space.sm, alignContent: "start", padding: space.md, fontSize: font.sm, color: color.fg },
	title: { margin: 0, fontSize: font.base, fontWeight: 600 },
	text: { margin: 0, color: color.muted, overflowWrap: "anywhere" },
	list: { margin: 0, padding: 0, listStyle: "none", display: "grid", gap: space.xxs, fontVariantNumeric: "tabular-nums" },
})

// five panels sharing a narrow frame, every one at its smallest allowed: a URL and a German compound
// with nowhere to break, Arabic text, 1,284 rows that scroll in their own panel, and a panel that
// starts folded away
const rows = Array.from({ length: 1284 }, (_, i) => `Row ${(i + 1).toLocaleString("en")}`)

const pane = <M>(h: Html.H<M>, title: string, text: string) =>
	h.div.attrs(sx(styles.pane)).children(
		h.h3.attrs({ dir: "auto", ...sx(styles.title) }).children(title),
		h.p.attrs({ dir: "auto", ...sx(styles.text) }).children(text),
	)

export const ResizablePanelsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Resizable(h, {
			label: germanLabel,
			panels: [
				{ id: "folded", label: "Folders", defaultSize: 0, min: 10, max: 30, collapsible: true, content: pane(h, "Folders", "Inbox") },
				{ id: "url", label: longTitle, defaultSize: 20, min: 10, max: 40, content: pane(h, longTitle, longUrl) },
				{ id: "de", label: germanLabel, defaultSize: 20, min: 10, content: pane(h, germanLabel, longFile) },
				{ id: "ar", label: "الرسائل", defaultSize: 20, min: 10, content: pane(h, "الرسائل", "تمت مراجعة العقد وإرفاق الملاحظات على البندين الرابع والسابع.") },
				{
					id: "rows", label: "1,284 rows", defaultSize: 40, min: 10,
					content: h.div.attrs(sx(styles.pane)).children(
						h.ul.attrs({ "aria-label": "Rows", ...sx(styles.list) }).children(rows.map((row) => h.li.key(row).children(row))),
					),
				},
			],
		}),
	)

export const example = { title: "Worst case", stage: "fill" }
