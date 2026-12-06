import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { RepeatingFields, rowLabel } from "../../../../src/forms/RepeatingFields.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl } from "../_shared/worst-data.ts"

// Line items at their limit: a description that runs on, one with nowhere to break, Arabic, Japanese
// and emoji, a one-letter item, a quantity of 9,999 and a price in the billions, and an empty row
// with its errors showing.

const Row = Schema.Struct({ id: Schema.String, description: Schema.String, quantity: Schema.String, price: Schema.String })
type Row = typeof Row.Type

const MAX = 12

const start: ReadonlyArray<Row> = [
	{ id: "long", description: longTitle, quantity: "1", price: "1,250.00" },
	{ id: "url", description: longUrl, quantity: "9999", price: "0.01" },
	{ id: "ar", description: "رسوم الشحن الدولي والتخليص الجمركي", quantity: "3", price: "480.00" },
	{ id: "ja", description: "年間保守契約（オンサイト対応・二十四時間)", quantity: "12", price: "98,000.00" },
	{ id: "emoji", description: "🚚 Same-day courier 📦", quantity: "1", price: "45.00" },
	{ id: "x", description: "X", quantity: "1", price: "2,147,483,647.99" },
	{ id: "empty", description: "", quantity: "", price: "" },
	...Array.from({ length: 5 }, (_, i): Row => ({ id: `r${i}`, description: `Pallet ${i + 1}`, quantity: "40", price: "18.50" })),
]

const Field = Schema.Literals(["description", "quantity", "price"])

const Message = UiSchema.TaggedEnum({
	UpdatedLine: { id: Schema.String, field: Field, value: Schema.String },
	ClickedAdd: {},
	ClickedRemove: { id: Schema.String },
	MovedLine: { id: Schema.String, to: Schema.Number },
})

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, inlineSize: "min(100%, 44rem)" } })

const errorOf = (row: Row, field: typeof Field.Type) =>
	row.id === "empty" ? { description: "Describe the item", quantity: "Enter 1 to 9,999", price: "Enter a price" }[field] : undefined

export const RepeatingFieldsWorstCase = Html.component({
	name: "RepeatingFieldsWorstCase",
	model: Schema.Struct({ rows: Schema.Array(Row), nextId: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ rows: start, nextId: 1 }),
	update: {
		UpdatedLine: ($, { id, field, value }) => $.evolve({ rows: (rows) => rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)) }),
		ClickedAdd: ($) =>
			$.model.rows.length >= MAX
				? $.model
				: $.evolve({ rows: (rows) => [...rows, { id: `new-${$.model.nextId}`, description: "", quantity: "", price: "" }], nextId: (n) => n + 1 }),
		ClickedRemove: ($, { id }) => ($.model.rows.length <= 1 ? $.model : $.evolve({ rows: (rows) => rows.filter((row) => row.id !== id) })),
		MovedLine: ($, { id, to }) =>
			$.evolve({
				rows: (rows) => {
					const row = rows.find((r) => r.id === id)
					if (row === undefined) return rows
					const rest = rows.filter((r) => r.id !== id)
					const at = Math.max(0, Math.min(to, rest.length))
					return [...rest.slice(0, at), row, ...rest.slice(at)]
				},
			}),
	},
	view: (h, model) => {
		const cell = (row: Row, index: number, field: typeof Field.Type, label: string) => {
			const error = errorOf(row, field)
			return FormField(h, { id: `worst-lines-${row.id}-${field}`, label, labelStyle: rowLabel, ...(error === undefined ? {} : { error }) }, (attrs) =>
				Input(h, { invalid: error !== undefined })
					.attrs({ ...attrs, inputmode: field === "description" ? undefined : "decimal", "aria-label": `${label}, item ${index + 1}` })
					.value(row[field])
					.on("input", ({ value }) => Message.UpdatedLine({ id: row.id, field, value })))
		}
		return h.div.attrs(sx(styles.frame)).children(
			RepeatingFields(h, {
				id: "worst-lines",
				legend: "Line items",
				description: "Every item on invoice INV-2026-000184 for Northwind Industries Holdings, in the order they'll print.",
				rows: model.rows,
				noun: "item",
				min: 1,
				max: MAX,
				columns: "minmax(0, 1fr) 6rem 9rem",
				headings: ["Description", "Quantity", "Unit price"],
				onAdd: Message.ClickedAdd(),
				onRemove: (id) => Message.ClickedRemove({ id }),
				onMove: (id, to) => Message.MovedLine({ id, to }),
				row: (row, index) => [
					cell(row, index, "description", "Description"),
					cell(row, index, "quantity", "Quantity"),
					cell(row, index, "price", "Unit price"),
				],
			}),
		)
	},
})

export const example = { title: "Worst case", uses: "input" }
