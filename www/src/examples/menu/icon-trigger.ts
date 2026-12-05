import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Menu } from "../../../../src/Menu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", inlineSize: "min(100%, 26rem)", margin: 0, padding: 0, listStyle: "none", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
	row: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, paddingBlock: space.sm, paddingInline: space.md, fontSize: font.sm, color: color.fg },
	divider: { borderBlockStartWidth: 1, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	muted: { color: color.muted },
	stack: { display: "grid", justifyItems: "center", gap: space.lg, inlineSize: "100%" },
	status: { margin: 0, fontSize: font.sm },
})

const files = [
	{ id: "brief", name: "Launch brief.pdf", size: "1.2 MB" },
	{ id: "logo", name: "Logo, dark.svg", size: "18 KB" },
	{ id: "budget", name: "Event budget.xlsx", size: "64 KB" },
]

const Message = UiSchema.TaggedEnum({ Picked: { file: Schema.String, action: Schema.String } })

export const FileRowActions = Html.component({
	name: "FileRowActions",
	model: Schema.Struct({ last: Schema.String }),
	message: Message,
}).make({
	init: () => ({ last: "" }),
	update: { Picked: ($, { file, action }) => $.evolve({ last: `${action} ${file}` }) },
	view: (h, { last }) => h.div.attrs(sx(styles.stack)).children(
		h.ul.attrs(sx(styles.list)).children(files.map((file, i) =>
			h.li.key(file.id).attrs(sx(styles.row, i > 0 && styles.divider)).children(
				h.span.children(file.name, " ", h.span.attrs(sx(styles.muted)).children(file.size)),
				// an icon-only trigger still has a name: the label is read, the "⋯" is shown
				Menu(h, {
					key: file.id,
					props: {
						label: `Actions for ${file.name}`,
						iconOnly: true,
						size: "xs",
						align: "end",
						entries: [
							{ _tag: "Item", value: "Downloaded", label: "Download" },
							{ _tag: "Item", value: "Renamed", label: "Rename" },
							{ _tag: "Separator" },
							{ _tag: "Item", value: "Removed", label: "Remove", tone: "danger" },
						],
					},
					onEmit: {
						RequestedPick: ({ value }) => Message.Picked({ file: file.name, action: value }),
						RequestedToggle: () => undefined,
						RequestedPickRadio: () => undefined,
					},
				}),
			))),
		h.p.attrs({ role: "status", ...sx(styles.muted, styles.status) }).children(last === "" ? "Open a row's ⋯ menu." : `${last}.`),
	),
})

export const example = {
	title: "Row actions",
	description: "A small icon-only trigger at the end of each row, with the menu lined up to its right edge.",
	order: 2,
}
