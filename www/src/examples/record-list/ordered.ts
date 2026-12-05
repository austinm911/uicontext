import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RecordList } from "../../../../src/RecordList.ts"
import { Item } from "../../../../src/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields, issues } from "../_shared/issues.ts"

// A flat list in an order people set by hand: drag a row, or press Alt+Up and Alt+Down on it. Each
// move asks with RequestedReorder; the app keeps the order.

const styles = stylex.create({
	frame: { blockSize: 320, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	RequestedMove: { item: Schema.String, before: Schema.NullOr(Schema.String) },
})

const move = (records: ReadonlyArray<Item>, item: string, before: string | null): ReadonlyArray<Item> => {
	const moving = records.find((r) => r.id === item)
	if (moving === undefined) return records
	const rest = records.filter((r) => r.id !== item)
	const at = before === null ? rest.length : rest.findIndex((r) => r.id === before)
	return [...rest.slice(0, at), moving, ...rest.slice(at)]
}

export const PlannedList = Html.component({
	name: "PlannedList",
	model: Schema.Struct({ records: Schema.Array(Item) }),
	message: Message,
}).make({
	init: () => ({ records: issues.filter((issue) => issue.values["status"] === "todo") }),
	update: {
		RequestedMove: ($, { item, before }) => $.evolve({ records: (records) => move(records, item, before) }),
	},
	view: (h, { records }) =>
		h.div.attrs(sx(styles.frame)).children(
			RecordList(h, {
				props: {
					label: "Next up",
					records,
					fields: issueFields,
					columns: [{ key: "priority", at: "start", compact: true }, { key: "estimate" }, { key: "assignee", compact: true }],
					reorderable: true,
					selectable: false,
				},
				onEmit: {
					RequestedReorder: ({ item, before }) => Message.RequestedMove({ item, before }),
					RequestedEdit: () => undefined,
					RequestedOpen: () => undefined,
					RequestedView: () => undefined,
					RequestedAction: () => undefined,
					RequestedCreate: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Ordered by hand",
	description: "A flat list people put in order. Drag a row, or press Alt+Up and Alt+Down on it.",
	order: 1,
	stage: "fill",
}
