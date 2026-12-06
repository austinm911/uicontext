import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type FileVersion, VersionHistory } from "../../../../src/canvas/VersionHistory.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, christopher, fox, germanLabel, j, longTitle, longUrl, worstNow, xiuying } from "../_shared/worst-data.ts"

// A narrow panel: the longest version name, a word with nowhere to break, a note in Arabic, a run of
// 1,284 autosaves folded into one line, a version from years ago, and a file with no versions yet.
const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: space.xl },
	panel: { inlineSize: "min(100%, 260px)", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

const ago = (minutes: number) => new Date(Date.parse(worstNow) - minutes * 60_000).toISOString()
const authors = [j.name, fox.name, xiuying.name]
const autosaves: ReadonlyArray<FileVersion> = Array.from({ length: 1284 }, (_, i) => ({
	id: `auto-${i}`, name: null, author: authors[i % 3]!, at: ago(60 * 30 + i * 7),
}))

const versions: ReadonlyArray<FileVersion> = [
	{ id: "now", name: null, author: christopher.name, at: ago(0) },
	{ id: "long", name: longTitle, note: `Spec moved to ${longUrl}`, author: aleksandra.name, at: ago(42) },
	{ id: "german", name: `${germanLabel}überarbeitung`, author: j.name, at: ago(60 * 20) },
	...autosaves,
	{ id: "arabic", name: "مراجعة التصميم", note: "تمت الموافقة على الشاشة الرئيسية والتسجيل قبل التسليم.", author: "ليلى حداد", at: ago(60 * 24 * 200) },
	{ id: "first", name: "v", author: j.name, at: "2019-03-14T09:00:00Z" },
]

const Message = UiSchema.TaggedEnum({ PickedVersion: { id: Schema.String }, ToggledRun: { first: Schema.String }, ClickedRestore: { id: Schema.String } })

export const VersionHistoryWorstCase = Html.component({
	name: "VersionHistoryWorstCase",
	model: Schema.Struct({ current: Schema.NullOr(Schema.String), open: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ current: "long", open: [] }),
	update: {
		PickedVersion: ($, { id }) => $.evolve({ current: id }),
		ToggledRun: ($, { first }) => $.evolve({ open: (o) => (o.includes(first) ? o.filter((x) => x !== first) : [...o, first]) }),
		ClickedRestore: ($) => $.evolve({ current: null }),
	},
	view: (h, m) =>
		h.div.attrs(sx(styles.row)).children(
			h.div.key("full").attrs(sx(styles.panel)).children(VersionHistory(h, {
				versions, current: m.current, open: m.open, now: worstNow,
				onCurrentChange: (id) => Message.PickedVersion({ id }),
				onToggleRun: (first) => Message.ToggledRun({ first }),
				onRestore: (id) => Message.ClickedRestore({ id }),
			})),
			h.div.key("empty").attrs(sx(styles.panel)).children(VersionHistory(h, {
				versions: [], current: null, open: [], now: worstNow,
				onCurrentChange: (id) => Message.PickedVersion({ id }),
				onToggleRun: (first) => Message.ToggledRun({ first }),
			})),
		),
})

export const example = { title: "Worst case" }
