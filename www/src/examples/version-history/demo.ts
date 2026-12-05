import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type FileVersion, VersionHistory } from "../../../../src/canvas/VersionHistory.ts"
import { sx } from "../../../../src/Sx.ts"
import { corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ panel: { inlineSize: "min(100%, 300px)", borderWidth: 1, borderStyle: "solid", borderColor: "light-dark(#ececef, #232327)", borderRadius: corner.card } })

const now = "2026-11-30T13:45:00.000Z"
const ago = (minutes: number) => new Date(Date.parse(now) - minutes * 60_000).toISOString()
const versions: ReadonlyArray<FileVersion> = [
	{ id: "v6", name: null, author: "Alex Kim", at: ago(2) },
	{ id: "v5", name: null, author: "Tom Okafor", at: ago(31) },
	{ id: "v4", name: null, author: "Priya Raman", at: ago(52) },
	{ id: "v3", name: "Handoff — sprint 14", note: "Home and onboarding ready for build.", author: "Priya Raman", at: ago(60 * 26) },
	{ id: "v2", name: null, author: "Leah Brandt", at: ago(60 * 50) },
	{ id: "v1", name: "Before crit", author: "Alex Kim", at: ago(60 * 76) },
]

const Message = UiSchema.TaggedEnum({ PickedVersion: { id: Schema.String }, ToggledRun: { first: Schema.String }, ClickedRestore: { id: Schema.String } })

// Picking a version previews it; Restore brings it back as the newest version.
export const FileHistory = Html.component({
	name: "FileHistory",
	model: Schema.Struct({ current: Schema.NullOr(Schema.String), open: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ current: null, open: [] }),
	update: {
		PickedVersion: ($, { id }) => $.evolve({ current: id }),
		ToggledRun: ($, { first }) => $.evolve({ open: (o) => (o.includes(first) ? o.filter((x) => x !== first) : [...o, first]) }),
		ClickedRestore: ($) => $.evolve({ current: null }),
	},
	view: (h, m) =>
		h.div.attrs(sx(styles.panel)).children(VersionHistory(h, {
			versions, current: m.current, open: m.open, now,
			onCurrentChange: (id) => Message.PickedVersion({ id }),
			onToggleRun: (first) => Message.ToggledRun({ first }),
			onRestore: (id) => Message.ClickedRestore({ id }),
		})),
})

export const example = { title: "A file's history", description: "Named versions stand out; autosaves between them fold into one line." }
