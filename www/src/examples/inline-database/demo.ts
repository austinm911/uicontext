import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { viewOf } from "../../../../src/domain/Record.ts"
import { Board } from "../../../../src/kit/Board.ts"
import { InlineDatabase } from "../../../../src/kit/InlineDatabase.ts"
import { Item, Value, type Property } from "../../../../src/kit/Property.ts"
import { Table } from "../../../../src/kit/Table.ts"
import { sx } from "../../../../src/Sx.ts"

// A hiring tracker inside a page. InlineDatabase draws the frame: the collection's title, its saved
// views and the add button. The app draws the records in the `view` slot with any record view, here
// a Table for "All candidates" and a Board for "By stage".

const styles = stylex.create({
	frame: { inlineSize: "100%" },
	grid: { blockSize: "var(--rows)" },
	board: { blockSize: 340 },
})

const fields: ReadonlyArray<Property> = [
	{
		key: "stage",
		label: "Stage",
		kind: "select",
		options: [
			{ value: "screen", label: "Screen", tone: "gray" },
			{ value: "interview", label: "Interview", tone: "blue" },
			{ value: "offer", label: "Offer", tone: "green" },
		],
	},
	{ key: "role", label: "Role", kind: "text" },
]

const seed: ReadonlyArray<Item> = [
	{ id: "c1", title: "Amara Okafor", values: { stage: "interview", role: "Backend engineer" } },
	{ id: "c2", title: "Jonas Weber", values: { stage: "screen", role: "Product designer" } },
	{ id: "c3", title: "Sofia Marino", values: { stage: "offer", role: "Backend engineer" } },
	{ id: "c4", title: "Kenji Sato", values: { stage: "screen", role: "Support lead" } },
]

const views = [
	{ id: "all", label: "All candidates", layout: "table" },
	{ id: "stage", label: "By stage", layout: "board" },
] as const

const Message = UiSchema.TaggedEnum({
	PickedView: { view: Schema.String },
	RenamedDatabase: { title: Schema.String },
	AddedCandidate: {},
	EditedCandidate: { item: Schema.String, key: Schema.String, value: Value },
})

export const HiringTracker = Html.component({
	name: "HiringTracker",
	model: Schema.Struct({ title: Schema.String, view: Schema.String, records: Schema.Array(Item), added: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ title: "Hiring tracker", view: "all", records: seed, added: null }),
	update: {
		PickedView: ($, { view }) => $.evolve({ view }),
		RenamedDatabase: ($, { title }) => $.evolve({ title }),
		AddedCandidate: ($) =>
			$.evolve({
				records: (r) => [...r, { id: `c${r.length + 1}`, title: "New candidate", values: { stage: "screen" } }],
				// the new row's first cell takes focus, so typing names the candidate
				added: `c${$.model.records.length + 1}`,
			}),
		EditedCandidate: ($, { item, key, value }) =>
			$.evolve({
				records: (r) => r.map((i) => (i.id !== item ? i : key === "title" ? { ...i, title: String(value) } : { ...i, values: { ...i.values, [key]: value } })),
			}),
	},
	view: (h, { title, view, records, added }) => {
		const body = (
			view === "stage"
				? h.div.attrs(sx(styles.board)).children(
					Board(h, {
						key: "board",
						props: { label: title, records, fields, view: viewOf({ groupBy: "stage" }, "board"), create: "New candidate" },
						onEmit: {
							RequestedEdit: ({ item, key, value }) => Message.EditedCandidate({ item, key, value }),
							RequestedCreate: () => Message.AddedCandidate(),
							RequestedView: () => undefined,
							RequestedReorder: () => undefined,
							RequestedOpen: () => undefined,
							RequestedAction: () => undefined,
							Selected: () => undefined,
						},
					}),
				)
				: h.div.attrs(sx(styles.grid)).style({ "--rows": `${(records.length + 1) * 37 + 46}px` }).children(
					Table(h, {
						key: "table",
						props: { label: title, records, fields, title: { label: "Candidate", width: 220, editable: true }, selectable: false, rowHeight: 37, ...(added === null ? {} : { focusRecord: added }) },
						onEmit: {
							RequestedEdit: ({ item, key, value }) => Message.EditedCandidate({ item, key, value }),
							RequestedCreate: () => Message.AddedCandidate(),
							RequestedOpen: () => undefined,
							RequestedAction: () => undefined,
							RequestedAddColumn: () => undefined,
							RequestedCellAction: () => undefined,
							RequestedColumnAction: () => undefined,
							RequestedView: () => undefined,
							RequestedReorder: () => undefined,
							Selected: () => undefined,
						},
					}),
				)
		)
		return h.div.attrs(sx(styles.frame)).children(
			InlineDatabase(h, {
				props: { block: "hiring", title, views, view, count: records.length, create: "New candidate" },
				onEmit: {
					RequestedView: ({ view }) => Message.PickedView({ view }),
					RequestedTitle: ({ title }) => Message.RenamedDatabase({ title }),
					RequestedCreate: () => Message.AddedCandidate(),
					RequestedOpen: () => undefined,
				},
				slots: { view: body },
			}),
		)
	},
})

export const example = { title: "Switching views", stage: "fill", uses: "board domain property table" }
