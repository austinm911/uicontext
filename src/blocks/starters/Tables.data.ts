import type { Item, Property } from "../../kit/Property.ts"
import type { TableColumn } from "../../kit/Table.ts"

const shared: ReadonlyArray<Property> = [
	{ key: "stage", label: "Status", kind: "select", options: [
		{ value: "active", label: "Active", tone: "green" },
		{ value: "review", label: "Needs review", tone: "orange" },
		{ value: "new", label: "New", tone: "blue" },
	] },
	{ key: "updated", label: "Last touch", kind: "date" },
]
export const contactFields: ReadonlyArray<Property> = [
	{ key: "company", label: "Company", kind: "text" }, { key: "email", label: "Email", kind: "text" }, ...shared,
]
export const companyFields: ReadonlyArray<Property> = [
	{ key: "sector", label: "Industry", kind: "text" }, { key: "headcount", label: "Employees", kind: "number" }, ...shared,
]
export const contactColumns: ReadonlyArray<TableColumn> = [
	{ key: "company", width: 145 }, { key: "stage", width: 125 }, { key: "email", width: 220 }, { key: "updated", width: 143 },
]
export const companyColumns: ReadonlyArray<TableColumn> = [
	{ key: "sector", width: 152 }, { key: "stage", width: 125 }, { key: "headcount", width: 145 }, { key: "updated", width: 143 },
]
const contacts = [
	["Iris Chen", "Morrow Studio", "iris@morrow.example", "active", "2026-11-24"],
	["Samira Desai", "Fieldwork", "samira@fieldwork.example", "review", "2026-11-23"],
	["Theo Robinson", "Common Thread", "theo@common.example", "active", "2026-11-22"],
	["Lena Ortiz", "Northline", "lena@northline.example", "new", "2026-11-21"],
	["Miles Park", "Pollen", "miles@pollen.example", "active", "2026-11-20"],
	["Avery Grant", "Morrow Studio", "avery@morrow.example", "review", "2026-11-19"],
	["Julian Rivera", "Paper Plane", "julian@paperplane.example", "new", "2026-11-18"],
	["Sydney Hall", "Wayfinder", "sydney@wayfinder.example", "active", "2026-11-17"],
] as const
const companies = [
	["Morrow Studio", "Design", 28, "active", "2026-11-24"], ["Fieldwork", "Software", 74, "review", "2026-11-23"],
	["Common Thread", "Retail", 103, "active", "2026-11-22"], ["Northline", "Services", 47, "new", "2026-11-21"],
	["Pollen", "Research", 16, "active", "2026-11-20"], ["Paper Plane", "Education", 42, "new", "2026-11-18"],
	["Wayfinder", "Logistics", 210, "active", "2026-11-17"],
] as const
export const contactsSeed: ReadonlyArray<Item> = contacts.map(([title, company, email, stage, updated], i) => ({
	id: `contact-${i}`, title, values: { company, email, stage, updated },
}))
export const companiesSeed: ReadonlyArray<Item> = companies.map(([title, sector, headcount, stage, updated], i) => ({
	id: `company-${i}`, title, values: { sector, headcount, stage, updated },
}))
