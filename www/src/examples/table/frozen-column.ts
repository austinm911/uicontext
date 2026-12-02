import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { View, viewOf } from "../../../../src/domain/Record.ts"
import { Table } from "../../../../src/kit/Table.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields, issues } from "../_shared/issues.ts"

// The row number and the title column stay put while the other columns scroll sideways. Wide
// columns in a narrow frame show it: scroll the grid to the right.

const styles = stylex.create({
	frame: { blockSize: 320, inlineSize: "min(100%, 560px)", marginInline: "auto" },
})

const Message = UiSchema.TaggedEnum({ ChangedView: { view: View } })

export const FrozenTitleGrid = Html.component({
	name: "FrozenTitleGrid",
	model: Schema.Struct({ view: View }),
	message: Message,
}).make({
	init: () => ({
		view: viewOf({ widths: { status: 160, priority: 150, assignee: 180, labels: 200, estimate: 130, due: 150, customer: 220, impact: 140 } }),
	}),
	update: { ChangedView: ($, { view }) => $.evolve({ view }) },
	view: (h, { view }) =>
		h.div.attrs(sx(styles.frame)).children(
			Table(h, {
				props: {
					label: "Issues",
					// several grids on one page each need their own id for agents
					agentId: "table:frozen-example",
					records: issues,
					fields: issueFields,
					view,
					title: { label: "Issue", width: 240 },
					resizable: true,
					selectable: false,
					readOnly: "This example only scrolls and resizes.",
				},
				onEmit: {
					// dragging a column's edge asks for a view with the new width
					RequestedView: ({ view }) => Message.ChangedView({ view }),
					RequestedEdit: () => undefined,
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					RequestedCreate: () => undefined,
					RequestedReorder: () => undefined,
					RequestedCellAction: () => undefined,
					RequestedAddColumn: () => undefined,
					RequestedColumnAction: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Frozen title column",
	description: "The title column stays in place while the rest scroll sideways. Drag a column's edge to resize it.",
	order: 3,
	stage: "fill",
}
