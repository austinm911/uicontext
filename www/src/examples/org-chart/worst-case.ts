import type { Html } from "effect/ui/html"
import { OrgChart, type OrgPerson } from "../../../../src/OrgChart.ts"
import { aleksandra, bot, christopher, fox, j, konstantin, ngocHan, xiuying } from "../_shared/worst-case.ts"

// long names and titles, "J", emoji, Chinese and Arabic, a team name with nowhere to break, a
// manager with 48 reports, a chain six deep, an open role, and someone whose manager left the list
const people: ReadonlyArray<OrgPerson> = [
	{ id: "ceo", name: christopher.name, title: "Chief Executive Officer and Chair of the Board of Directors", manager: null, note: "San Francisco · New York · London" },
	{ id: "cto", name: aleksandra.name, title: "Chief Technology Officer", manager: "ceo", team: "Plattforminfrastrukturentwicklung" },
	{ id: "coo", name: "Jo", title: "COO", manager: "ceo" },
	{ id: "ar", name: "عبد الرحمن الهاشمي", title: "مدير العمليات الإقليمي", manager: "ceo", team: "الشرق الأوسط" },
	{ id: "e1", name: konstantin.name, title: "Engineering Manager", manager: "cto" },
	{ id: "e2", name: ngocHan.name, title: "Staff Engineer", manager: "e1" },
	{ id: "e3", name: xiuying.name, title: "高级工程师", manager: "e2" },
	{ id: "e4", name: fox.name, title: "Engineer", manager: "e3", note: "On leave until 14 March 2027" },
	{ id: "agent", name: bot.name, title: "Agent", manager: "e4" },
	{ id: "open", name: "Principal Security Engineer, Identity and Access Management", title: "Reports to the CTO", manager: "cto", open: true, note: "Interviewing" },
	...Array.from({ length: 48 }, (_, i) => ({ id: `s${i}`, name: `Support Agent ${i + 1}`, title: "Customer Support", manager: "coo", ...(i === 0 ? { note: "Night shift" } : {}) })),
	{ id: "orphan", name: j.name, title: "Contractor", manager: "someone-who-left" },
]

export const OrgChartWorstCase = <M>(h: Html.H<M>) =>
	OrgChart(h, { key: "worst", props: { label: "Northwind", people, depth: 3, value: "agent" } })

export const example = { title: "Worst case" }
