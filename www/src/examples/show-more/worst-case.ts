import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { moreLabel, ShowMore } from "../../../../src/ShowMore.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { aleksandra, christopher, fox, germanLabel, xiuying } from "../_shared/worst-data.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.lg, inlineSize: "min(100%, 26rem)" },
	card: { paddingInline: space.md, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	label: { margin: 0, paddingBlockStart: space.sm, fontSize: font.xs, color: color.faint },
	who: { margin: 0, paddingBlockStart: space.sm, fontSize: font.sm, color: color.muted },
})

// nothing yet, one of one, a German noun with nowhere to break, a page of 1,000 out of 1,284,567
// still loading, a feed with no total, and long names cut short in a sentence
const cases = [
	{ key: "empty", label: "Nothing yet", shown: 0, total: 0, noun: "order" },
	{ key: "one", label: "One of one", shown: 1, total: 1, noun: "order" },
	{ key: "german", label: "German noun", shown: 20, total: 1284, noun: "Benachrichtigungseinstellung", nouns: germanLabel, step: 20 },
	{ key: "huge", label: "1,284,567 events, loading", shown: 1000, total: 1_284_567, noun: "event", step: 1000, loading: true },
	{ key: "open", label: "No total", shown: 9999, noun: "log line", step: 100 },
] as const

const watchers = [christopher.name, aleksandra.name, xiuying.name, fox.name, ...Array.from({ length: 1280 }, (_, i) => `Watcher ${i + 1}`)]

const Message = UiSchema.TaggedEnum({ RequestedMore: { key: Schema.String } })

export const ShowMoreWorstCase = Html.component({
	name: "ShowMoreWorstCase",
	model: Schema.Struct({ more: Schema.Record(Schema.String, Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ more: {} }),
	update: { RequestedMore: ($, { key }) => $.evolve({ more: (more) => ({ ...more, [key]: (more[key] ?? 0) + 1 }) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.rows)).children(
			cases.map((c) => {
				const step = "step" in c ? c.step : 0
				const total = "total" in c ? c.total : undefined
				const shown = Math.min(total ?? Infinity, c.shown + step * (model.more[c.key] ?? 0))
				return h.div.key(c.key).attrs(sx(styles.card)).children(
					h.p.attrs(sx(styles.label)).children(c.label),
					ShowMore(h, {
						shown,
						...(total === undefined ? {} : { total }),
						noun: c.noun,
						...("nouns" in c ? { nouns: c.nouns } : {}),
						...("step" in c ? { step: c.step } : {}),
						loading: "loading" in c && c.loading,
						onMore: Message.RequestedMore({ key: c.key }),
					}),
				)
			}),
			h.div.attrs(sx(styles.card)).children(
				h.p.attrs(sx(styles.who)).children(`Watching: ${moreLabel(watchers.slice(0, 2), watchers.length, "en")}`),
				ShowMore(h, { shown: 2, total: watchers.length, noun: "watcher", align: "center", onMore: Message.RequestedMore({ key: "watchers" }) }),
			),
		),
})

export const example = { title: "Worst case" }
