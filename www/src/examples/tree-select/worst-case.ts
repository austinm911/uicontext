import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { TreeSelect, type TreeNode } from "../../../../src/TreeSelect.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 24rem)" } })

// eight levels deep, so the path on the button cuts off and the rows indent far
const deep: ReadonlyArray<TreeNode> = ["Company", "Engineering", "Platform Foundations", "Infrastructure", "Reliability", "Incident Response", "Postmortems", "2026"].map(
	(label, i) => ({ id: `d${i}`, label, parent: i === 0 ? null : `d${i - 1}` }),
)

// a file name with nowhere to break, one long German word, a one-letter folder, emoji, Chinese,
// Arabic, a big count, and a branch of 200
const folders: ReadonlyArray<TreeNode> = [
	...deep,
	{ id: "long", label: longFile, parent: null, detail: "1,284" },
	{ id: "german", label: germanLabel, parent: null },
	{ id: "x", label: "X", parent: null, detail: "0" },
	{ id: "emoji", label: "🎨 Design", parent: null },
	{ id: "cjk", label: "产品设计", parent: "emoji", detail: "12" },
	{ id: "rtl", label: "التصميم", parent: "emoji" },
	{ id: "archive", label: "Archive", parent: null, detail: "10,000" },
	...Array.from({ length: 200 }, (_, i) => ({ id: `a${i}`, label: `Project ${String(i + 1).padStart(3, "0")}`, parent: "archive" })),
]

const Message = UiSchema.TaggedEnum({ PickedFolder: { value: Schema.Array(Schema.String) }, PickedMany: { value: Schema.Array(Schema.String) } })

export const TreeSelectWorstCase = Html.component({
	name: "TreeSelectWorstCase",
	model: Schema.Struct({ folder: Schema.Array(Schema.String), many: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ folder: ["d7"], many: ["long", "german", "x", "cjk", "a0", "a1", "a2"] }),
	update: {
		PickedFolder: ($, { value }) => $.evolve({ folder: value }),
		PickedMany: ($, { value }) => $.evolve({ many: value }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			TreeSelect(h, {
				key: "folder",
				props: { id: "worst-folder", label: "Move to", nodes: folders, value: model.folder },
				onEmit: { RequestedChange: ({ value }) => Message.PickedFolder({ value }) },
			}),
			TreeSelect(h, {
				key: "many",
				props: { id: "worst-many", label: "Share with", nodes: folders, value: model.many, multiple: true },
				onEmit: { RequestedChange: ({ value }) => Message.PickedMany({ value }) },
			}),
		),
})

export const example = { title: "Worst case" }
