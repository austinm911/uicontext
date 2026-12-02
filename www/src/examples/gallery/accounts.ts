import type { Item, Property } from "../../../../src/kit/Property.ts"
import { reps } from "../_shared/deals.ts"

// A CRM's accounts. The cover is a file field; accounts without one (or with one that fails to load)
// show their initial.

/** A soft two-tone cover, drawn inline so the example needs no image files. */
const cover = (from: string, to: string) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="160" height="90" fill="url(#g)"/><circle cx="128" cy="22" r="34" fill="#ffffff" fill-opacity="0.18"/></svg>`,
	)}`

export const accountFields: ReadonlyArray<Property> = [
	{ key: "cover", label: "Cover", kind: "attachment" },
	{
		key: "tier",
		label: "Tier",
		kind: "select",
		options: [
			{ value: "enterprise", label: "Enterprise", tone: "purple" },
			{ value: "growth", label: "Growth", tone: "blue" },
			{ value: "starter", label: "Starter", tone: "gray" },
		],
	},
	{ key: "owner", label: "Owner", kind: "person", options: reps, empty: "No owner" },
	{ key: "arr", label: "ARR", kind: "number", format: { style: "currency", currency: "USD", decimals: 0 } },
	{ key: "website", label: "Website", kind: "url" },
	{ key: "health", label: "Health", kind: "rating", max: 5 },
]

export const accounts: ReadonlyArray<Item> = [
	{ id: "a1", title: "Northwind Freight", values: { cover: [cover("#4f46e5", "#06b6d4")], tier: "enterprise", owner: "maya", arr: 184000, website: "https://northwind.example", health: 4 } },
	{ id: "a2", title: "Halcyon Health", values: { cover: [cover("#059669", "#a3e635")], tier: "growth", owner: "omar", arr: 62000, website: "https://halcyon.example", health: 5 } },
	{ id: "a3", title: "Bluebird Credit Union", values: { cover: [cover("#0ea5e9", "#6366f1")], tier: "enterprise", owner: "lena", arr: 241000, website: null, health: 2 } },
	{ id: "a4", title: "Juniper Studios", values: { cover: [], tier: "starter", owner: null, arr: 4800, website: "https://juniper.example", health: 3 } },
	{ id: "a5", title: "Copperline Logistics", values: { cover: [], tier: "growth", owner: "maya", arr: 38500, website: null, health: 3 } },
]
