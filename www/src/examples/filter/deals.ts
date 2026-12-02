import type { Item, Property } from "../../../../src/domain/Record.ts"

// A sales pipeline: the deals a small team is working this quarter.

export const owners = [
	{ value: "ana", label: "Ana Ruiz", glyph: { _tag: "Person" as const, id: "ana", name: "Ana Ruiz", agent: false } },
	{ value: "kofi", label: "Kofi Mensah", glyph: { _tag: "Person" as const, id: "kofi", name: "Kofi Mensah", agent: false } },
	{ value: "lena", label: "Lena Park", glyph: { _tag: "Person" as const, id: "lena", name: "Lena Park", agent: false } },
]

export const dealFields: ReadonlyArray<Property> = [
	{
		key: "stage",
		label: "Stage",
		kind: "select",
		options: [
			{ value: "lead", label: "Lead", tone: "gray" },
			{ value: "qualified", label: "Qualified", tone: "blue" },
			{ value: "proposal", label: "Proposal", tone: "purple" },
			{ value: "won", label: "Won", tone: "green" },
			{ value: "lost", label: "Lost", tone: "red" },
		],
	},
	{ key: "owner", label: "Owner", kind: "person", empty: "No owner", options: owners },
	{ key: "amount", label: "Amount", kind: "number", format: { style: "currency", currency: "USD", decimals: 0 } },
	{ key: "close", label: "Close date", kind: "date" },
	{
		key: "source",
		label: "Source",
		kind: "select",
		options: [
			{ value: "inbound", label: "Inbound", tone: "yellow" },
			{ value: "referral", label: "Referral", tone: "orange" },
			{ value: "outbound", label: "Outbound", tone: "indigo" },
		],
	},
	{ key: "probability", label: "Probability", kind: "number", format: { style: "percent", decimals: 0 } },
]

const deal = (id: string, title: string, values: Item["values"]): Item => ({ id, title, values })

export const deals: ReadonlyArray<Item> = [
	deal("d1", "Northwind Freight: fleet tracking", { stage: "proposal", owner: "ana", amount: 84000, close: "2026-12-18", source: "inbound", probability: 0.6 }),
	deal("d2", "Halcyon Health: patient portal", { stage: "won", owner: "kofi", amount: 126000, close: "2026-11-20", source: "referral", probability: 1 }),
	deal("d3", "Bluebird Credit Union: renewal", { stage: "qualified", owner: "ana", amount: 32000, close: "2027-01-09", source: "outbound", probability: 0.4 }),
	deal("d4", "Juniper Schools: pilot", { stage: "lead", owner: "lena", amount: 12500, close: "2027-02-01", source: "inbound", probability: 0.1 }),
	deal("d5", "Copperline Mining: safety audit", { stage: "lost", owner: "kofi", amount: 58000, close: "2026-11-02", source: "outbound", probability: 0 }),
	deal("d6", "Atlas Dental Group: 40 seats", { stage: "won", owner: "ana", amount: 47500, close: "2026-11-28", source: "referral", probability: 1 }),
	deal("d7", "Riverbend Logistics: expansion", { stage: "proposal", owner: "lena", amount: 210000, close: "2026-12-30", source: "referral", probability: 0.5 }),
	deal("d8", "Marlow & Sons: starter plan", { stage: "qualified", owner: null, amount: 6400, close: null, source: "inbound", probability: 0.3 }),
]
