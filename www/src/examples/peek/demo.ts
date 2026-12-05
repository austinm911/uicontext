import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { RecordList } from "../../../../src/RecordList.ts"
import { Item, Value } from "../../../../src/Property.ts"
import { collectionKeymap, KeymapLegend } from "../../../../src/RecordKeys.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { applyEdit, issueFields, issues, issueShortcuts } from "../_shared/issues.ts"

// Peek is built into RecordList, Board and Data Grid: Space on a focused row, or the eye on a hovered row,
// opens the issue in a side sheet with every field. j and k step to the next and previous issue
// without closing it, Mod+Enter opens its page (RequestedOpen), and Escape closes it and puts focus
// back on the row it came from. Edits made in the sheet are the view's usual RequestedEdit.

const styles = stylex.create({
	stack: { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: space.xl },
	frame: { blockSize: 360, inlineSize: "100%" },
	status: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Message = UiSchema.TaggedEnum({
	RequestedEditIssue: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedOpenIssue: { item: Schema.String },
})

export const PeekIssues = Html.component({
	name: "PeekIssues",
	model: Schema.Struct({ records: Schema.Array(Item), outcomes: Schema.Array(Outcome), opened: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ records: issues, outcomes: [], opened: null }),
	update: {
		RequestedEditIssue: ($, { request, item, key, value }) =>
			$.evolve({
				records: (records) => records.map((r) => (r.id === item ? applyEdit(r, key, value) : r)),
				outcomes: (o) => [...o.slice(-10), { _tag: "Accepted", request }],
			}),
		RequestedOpenIssue: ($, { item }) => $.evolve({ opened: $.model.records.find((r) => r.id === item)?.prefix ?? item }),
	},
	view: (h, { records, outcomes, opened }) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.attrs(sx(styles.frame)).children(
				RecordList(h, {
					props: {
						label: "Backlog",
						records,
						fields: issueFields,
						view: { sort: [{ key: "priority", direction: "asc" }] },
						columns: [
							{ key: "priority", at: "start", compact: true },
							{ key: "status", at: "start", compact: true },
							{ key: "customer" },
							{ key: "estimate" },
							{ key: "assignee", compact: true },
						],
						shortcuts: issueShortcuts,
						outcomes,
					},
					onEmit: {
						RequestedEdit: (edit) => Message.RequestedEditIssue(edit),
						RequestedOpen: ({ item }) => Message.RequestedOpenIssue({ item }),
						RequestedAction: () => undefined,
						RequestedReorder: () => undefined,
						RequestedCreate: () => undefined,
						RequestedView: () => undefined,
						Selected: () => undefined,
					},
				}),
			),
			h.p
				.attrs({ role: "status", ...sx(styles.status) })
				.children(opened === null ? "Focus a row and press Space, or hover one and press the eye." : `Requested: open ${opened}`),
			KeymapLegend(h, collectionKeymap(issueShortcuts), "Peek keyboard shortcuts"),
		),
})

export const example = { title: "Backlog", uses: "record-list" }
