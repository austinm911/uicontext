import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Filter } from "../../../../src/domain/Record.ts"
import { FilterBar, filterItems } from "../../../../src/Filter.ts"
import { RecordList } from "../../../../src/RecordList.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields, issues } from "../_shared/issues.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// Just the filter: FilterBar edits one Filter, and `filterItems` applies it the way every record
// view does. Use it where the layout, sort and saved views are fixed.

const styles = stylex.create({
	stack: { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: space.lg, inlineSize: "100%" },
	frame: { blockSize: 320 },
})

const Message = UiSchema.TaggedEnum({ ChangedFilter: { filter: Filter } })

const filterable = issueFields.filter((field) => ["status", "priority", "assignee", "labels", "due"].includes(field.key))

export const BugFilter = Html.component({
	name: "BugFilter",
	model: Schema.Struct({ filter: Filter }),
	message: Message,
}).make({
	init: () => ({
		filter: { match: "all", conditions: [{ key: "labels", op: "hasAny", value: ["bug"] }] },
	}),
	update: { ChangedFilter: ($, { filter }) => $.evolve({ filter }) },
	view: (h, { filter }) => {
		const shown = filterItems(issues, filter, issueFields)
		return h.div.attrs(sx(styles.stack)).children(
			FilterBar(h, {
				props: { label: "Issues", properties: filterable, filter, saveAs: false, count: { shown: shown.length, total: issues.length } },
				onEmit: {
					RequestedChangeFilter: ({ filter }) => Message.ChangedFilter({ filter }),
					RequestedSelectView: () => undefined,
					RequestedSaveView: () => undefined,
					RequestedDeleteView: () => undefined,
				},
			}),
			h.div.attrs(sx(styles.frame)).children(
				RecordList(h, {
					props: {
						label: "Filtered issues",
						records: shown,
						fields: issueFields,
						columns: [{ key: "priority", at: "start", compact: true }, { key: "status", at: "start", compact: true }, { key: "labels" }, { key: "assignee", compact: true }],
						selectable: false,
						empty: { title: "No issues match", hint: "Remove a condition to see more." },
					},
					onEmit: {
						RequestedEdit: () => undefined,
						RequestedOpen: () => undefined,
						RequestedView: () => undefined,
						RequestedAction: () => undefined,
						RequestedReorder: () => undefined,
						RequestedCreate: () => undefined,
						Selected: () => undefined,
					},
				}),
			),
		)
	},
})

export const example = {
	title: "Filter bar",
	description: "The filter on its own, over a list. It starts on bugs; add a condition for priority or assignee.",
	order: 3,
	stage: "fill",
	uses: "record-list",
}
