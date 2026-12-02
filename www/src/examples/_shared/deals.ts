import type { Item, Property } from "../../../../src/kit/Property.ts"

// A sales team's open deals: a pipeline board, a calendar of close dates and a gallery of accounts
// all read these records and fields.

export const reps = [
	{ value: "maya", label: "Maya Chen", glyph: { _tag: "Person" as const, id: "maya", name: "Maya Chen", agent: false } },
	{ value: "omar", label: "Omar Haddad", glyph: { _tag: "Person" as const, id: "omar", name: "Omar Haddad", agent: false } },
	{ value: "lena", label: "Lena Fischer", glyph: { _tag: "Person" as const, id: "lena", name: "Lena Fischer", agent: false } },
]

export const dealFields: ReadonlyArray<Property> = [
	{
		key: "stage",
		label: "Stage",
		kind: "select",
		options: [
			{ value: "qualified", label: "Qualified", tone: "gray" },
			{ value: "demo", label: "Demo booked", tone: "blue" },
			{ value: "proposal", label: "Proposal", tone: "purple" },
			{ value: "negotiation", label: "Negotiation", tone: "orange" },
			{ value: "won", label: "Won", tone: "green" },
			{ value: "lost", label: "Lost", tone: "red" },
		],
	},
	{ key: "owner", label: "Owner", kind: "person", options: reps, empty: "No owner" },
	{ key: "value", label: "Value", kind: "number", format: { style: "currency", currency: "USD", decimals: 0 } },
	{ key: "close", label: "Close date", kind: "date" },
	{ key: "probability", label: "Probability", kind: "number", format: { style: "percent", decimals: 0 } },
]

const deal = (n: number, title: string, values: Item["values"], extra: Partial<Item> = {}): Item => ({
	id: `deal-${n}`,
	title,
	values,
	...extra,
})

export const deals: ReadonlyArray<Item> = [
	deal(1, "Northwind Freight: fleet tracking", { stage: "negotiation", owner: "maya", value: 84000, close: "2026-12-11", probability: 0.7 }),
	deal(2, "Halcyon Health: 40 more seats", { stage: "proposal", owner: "omar", value: 36000, close: "2026-12-04", probability: 0.5 }),
	deal(3, "Bluebird Credit Union: pilot", { stage: "demo", owner: "lena", value: 12000, close: "2026-12-18", probability: 0.3 }),
	deal(4, "Juniper Schools: district rollout", { stage: "qualified", owner: "maya", value: 140000, close: "2027-01-15", probability: 0.1 }),
	deal(5, "Copperline Energy: renewal", { stage: "negotiation", owner: "omar", value: 52000, close: "2026-12-04", probability: 0.8 }),
	deal(6, "Marlow & Pike: data export add-on", { stage: "proposal", owner: "lena", value: 9500, close: "2026-12-09", probability: 0.4 }),
	deal(7, "Oakridge Clinics: single sign-on", { stage: "demo", owner: null, value: 18000, close: "2026-12-04", probability: 0.2 }),
	deal(8, "Tidewater Logistics: annual plan", { stage: "won", owner: "maya", value: 61000, close: "2026-11-27", probability: 1 }),
	deal(9, "Kestrel Analytics: expansion", { stage: "qualified", owner: "omar", value: 24000, close: "2026-12-22", probability: 0.1 }),
	deal(10, "Fernhill Retail: point of sale sync", { stage: "proposal", owner: "maya", value: 31000, close: "2026-12-04", probability: 0.45 }, {
		locked: "Finance is reviewing this deal",
	}),
]

/** Applies an accepted edit to a deal. */
export const applyDealEdit = (record: Item, key: string, value: Item["values"][string]): Item =>
	key === "title" ? { ...record, title: String(value) } : { ...record, values: { ...record.values, [key]: value } }
