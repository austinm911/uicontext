import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Item, type Property, ValueView } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// A company record from a CRM base, one row per field kind. The same field and value read the
// same in a grid cell, on a card and in a record's side panel.

export const companyFields: ReadonlyArray<Property> = [
	{ key: "name", label: "Legal name", kind: "text" },
	{ key: "arr", label: "ARR", kind: "number", format: { style: "currency", currency: "USD", decimals: 0 } },
	{ key: "renewal", label: "Renewal", kind: "date" },
	{
		key: "stage",
		label: "Stage",
		kind: "select",
		options: [
			{ value: "trial", label: "Trial", tone: "blue" },
			{ value: "customer", label: "Customer", tone: "green" },
		],
	},
	{
		key: "segments",
		label: "Segments",
		kind: "multiSelect",
		options: [
			{ value: "logistics", label: "Logistics", tone: "orange" },
			{ value: "enterprise", label: "Enterprise", tone: "purple" },
		],
	},
	{
		key: "owner",
		label: "Owner",
		kind: "person",
		options: [{ value: "maya", label: "Maya Chen", glyph: { _tag: "Person", id: "maya", name: "Maya Chen", agent: false } }],
	},
	{ key: "signed", label: "Signed DPA", kind: "checkbox" },
	{ key: "website", label: "Website", kind: "url" },
	{ key: "email", label: "Billing email", kind: "email" },
	{ key: "phone", label: "Phone", kind: "phone" },
	{ key: "fit", label: "Fit", kind: "rating", max: 5 },
	{ key: "files", label: "Contracts", kind: "attachment" },
	{
		key: "contacts",
		label: "Contacts",
		kind: "relation",
		relation: { target: "Contacts", multiple: true },
		options: [
			{ value: "ct1", label: "Priya Raman" },
			{ value: "ct2", label: "Jonas Berg" },
		],
	},
	{
		key: "deals",
		label: "Open deals",
		kind: "rollup",
		result: "number",
		rollup: { relation: "deals", field: "status", aggregate: "count" },
	},
	{ key: "health", label: "Health", kind: "formula", formula: 'prop("ARR") / prop("Seats")', error: "Unknown field Seats" },
]

export const northwind: Item = {
	id: "co-1",
	title: "Northwind Freight",
	values: {
		name: "Northwind Freight Ltd.",
		arr: 184000,
		renewal: "2027-03-31",
		stage: "customer",
		segments: ["logistics", "enterprise"],
		owner: "maya",
		signed: true,
		website: "https://northwind.example",
		email: "billing@northwind.example",
		phone: "+44 20 7946 0321",
		fit: 4,
		files: ["https://files.example/northwind/msa-2026.pdf", "https://files.example/northwind/order-form.pdf"],
		contacts: ["ct1", "ct2"],
		deals: 3,
		health: null,
	},
}

const styles = stylex.create({
	list: {
		display: "grid",
		gridTemplateColumns: "minmax(7rem, max-content) minmax(0, 1fr)",
		columnGap: space.xl,
		rowGap: space.md,
		margin: 0,
		fontSize: font.sm,
	},
	label: { color: color.muted },
	value: { margin: 0, minWidth: 0 },
})

export const EveryKind = <M>(h: Html.H<M>) =>
	h.dl.attrs(sx(styles.list)).children(
		...companyFields.flatMap((field) => [
			h.dt.key(`l:${field.key}`).attrs(sx(styles.label)).children(field.label),
			h.dd
				.key(`v:${field.key}`)
				.attrs(sx(styles.value))
				.children(ValueView(h, { property: field, value: northwind.values[field.key] ?? null, locale: "en-US" })),
		]),
	)

export const example = {
	title: "Every kind",
	description: "Fifteen kinds of field on one company. A formula that can't compute shows `#ERROR` and says why on hover.",
	order: 1,
}
