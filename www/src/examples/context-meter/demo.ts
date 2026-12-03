import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ContextMeter } from "../../../../src/chat/ContextMeter.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Early, near the limit, and full",
	description: "Press a ring to see where the tokens go. From 80% it turns amber and offers a fresh chat that starts with a summary.",
	order: 1,
}

const Message = UiSchema.TaggedEnum({ ClickedSummarize: { chat: Schema.String } })

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", gap: space.xxl, alignItems: "center" },
	case: { display: "grid", gap: space.xs, justifyItems: "start" },
	label: { margin: 0, color: color.faint, fontSize: font.xs },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const cases = [
	{ key: "early", label: "A new chat", usage: { limit: 200_000, system: 2_100, files: 0, conversation: 6_400 } },
	{ key: "near", label: "A long review", usage: { limit: 200_000, system: 2_100, files: 96_000, conversation: 71_500 } },
	{ key: "full", label: "Out of room", usage: { limit: 128_000, system: 2_100, files: 64_000, conversation: 61_900 } },
] as const

export const ContextMeterDemo = Html.component({
	name: "ContextMeterDemo",
	model: Schema.Struct({ summarized: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ summarized: null }),
	update: { ClickedSummarize: ($, { chat }) => $.evolve({ summarized: chat }) },
	view: (h, model) =>
		h.div.children(
			h.div.attrs(sx(styles.row)).children(
				...cases.map((c) => h.div.key(c.key).attrs(sx(styles.case)).children(
					h.p.attrs(sx(styles.label)).children(c.label),
					ContextMeter(h, { key: c.key, props: { usage: c.usage }, onEmit: { RequestedSummary: () => Message.ClickedSummarize({ chat: c.label }) } }),
				)),
			),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(model.summarized === null ? "" : `Started a new chat from a summary of “${model.summarized}”.`),
		),
})
