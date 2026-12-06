import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Glyph, GlyphView } from "../../../../src/Glyph.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { worstActors } from "../_shared/worst-case.ts"

// a narrow column: initials from hard names (one letter, emoji, Chinese, Vietnamese, Arabic), an
// agent with a long name, and status and priority labels far longer than the shape
const styles = stylex.create({
	column: { display: "grid", gap: space.sm, inlineSize: "min(100%, 240px)" },
	sample: { display: "flex", alignItems: "center", gap: space.sm, minInlineSize: 0, fontSize: font.sm, color: color.fg, overflowWrap: "anywhere" },
})

const people: ReadonlyArray<{ readonly key: string; readonly glyph: Glyph; readonly label: string }> = [
	...worstActors.map((a, i) => ({
		key: a.id,
		glyph: { _tag: "Person" as const, id: a.id, name: a.name, agent: a.kind === "agent", ...(i % 3 === 0 ? { presence: "dnd" as const } : {}) },
		label: a.name,
	})),
	{ key: "rtl", glyph: { _tag: "Person", id: "nour", name: "نور الهدى", agent: false, presence: "active" }, label: "نور الهدى" },
]

const marks: ReadonlyArray<{ readonly key: string; readonly glyph: Glyph; readonly label: string }> = [
	{ key: "ring", glyph: { _tag: "Ring", color: color.caution, progress: 0.97, label: "Waiting for review from the security team" }, label: "Waiting for review from the security team" },
	{ key: "bars", glyph: { _tag: "Bars", level: 3, alert: true, label: "Urgent" }, label: "Urgent" },
	{ key: "text", glyph: { _tag: "Text", text: "🦊" }, label: "🦊 Fox’s channel" },
	{ key: "swatch", glyph: { _tag: "Swatch", color: color.info }, label: "Benachrichtigungseinstellungen" },
]

export const GlyphsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		[...people, ...marks].map(({ key, glyph, label }) => h.span.key(key).attrs(sx(styles.sample)).children(GlyphView(h, glyph, 20), label)),
	)

export const example = { title: "Worst case" }
