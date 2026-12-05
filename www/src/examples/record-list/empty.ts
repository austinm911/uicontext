import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RecordList } from "../../../../src/RecordList.ts"
import { Item } from "../../../../src/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields } from "../_shared/issues.ts"

// With no records, the list shows its empty state, and `empty.create` offers the first one.

const styles = stylex.create({
	frame: { blockSize: 280, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({ RequestedNewIssue: {} })

export const EmptyList = Html.component({
	name: "EmptyList",
	model: Schema.Struct({ records: Schema.Array(Item) }),
	message: Message,
}).make({
	init: () => ({ records: [] }),
	update: {
		RequestedNewIssue: ($) =>
			$.evolve({
				records: (records) => [
					...records,
					{ id: `eng-${150 + records.length}`, prefix: `ENG-${150 + records.length}`, title: "Untitled issue", values: { status: "todo" } },
				],
			}),
	},
	view: (h, { records }) =>
		h.div.attrs(sx(styles.frame)).children(
			RecordList(h, {
				props: {
					label: "Mobile app issues",
					records,
					fields: issueFields,
					columns: [{ key: "status", at: "start", compact: true }],
					empty: { title: "No issues yet", hint: "Issues for the mobile app show up here.", create: "New issue" },
				},
				onEmit: {
					RequestedCreate: () => Message.RequestedNewIssue(),
					RequestedEdit: () => undefined,
					RequestedOpen: () => undefined,
					RequestedView: () => undefined,
					RequestedAction: () => undefined,
					RequestedReorder: () => undefined,
					Selected: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Empty",
	description: "What a list says before it has records, with a button for the first one.",
	order: 2,
	stage: "fill",
}
