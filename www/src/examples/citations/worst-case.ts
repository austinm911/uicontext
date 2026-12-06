import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Citation, CiteChip, CiteList, CitedProse } from "../../../../src/Cite.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-case.ts"

// A title as long as a sentence, a bare link as the only title, Arabic and Chinese sources, one with
// nothing but its title, a source that's gone, and a marker numbered 128.

const styles = stylex.create({
	answer: { display: "flex", flexDirection: "column", gap: space.lg, inlineSize: "min(28rem, 100%)" },
	chips: { display: "flex", flexWrap: "wrap", gap: space.sm },
})

const sources: ReadonlyArray<Citation> = [
	{ id: "long", label: "1", title: longTitle, kind: "issue", source: "Northwind Industries Holdings / Billing / Escalations", snippet: `The legal entity field holds up to 255 characters, including “(Registration No. HRB 123456 B)”. ${germanLabel}.` },
	{ id: "url", label: "2", title: longUrl, kind: "web", href: longUrl },
	{ id: "ar", label: "3", title: "سياسة الفوترة للشركات", kind: "page", source: "المالية", snippet: "يجب أن يظهر الاسم القانوني كاملاً." },
	{ id: "zh", label: "4", title: "发票模板说明 🧾", kind: "file" },
	{ id: "bare", label: "5", title: "x" },
	{ id: "gone", label: "128", title: longFile, kind: "file", source: "Drive", unavailable: true },
]

const answer = [
	"Names are cut after 64 characters [1], which the template guide confirms [2]. The Arabic [3] and Chinese [4] templates have the same limit [5].",
	"",
	"The board deck says otherwise [128].",
].join("\n")

export const CitationsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.answer)).children(
		CitedProse(h, answer, sources),
		h.div.attrs(sx(styles.chips)).children(sources.map((c) => h.span.key(c.id).children(CiteChip(h, c, { variant: "chip" })))),
		CiteList(h, { citations: sources }),
	)

export const example = { title: "Worst case" }
