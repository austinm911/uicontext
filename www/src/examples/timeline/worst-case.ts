import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Item, Property } from "../../../../src/Property.ts"
import { Timeline } from "../../../../src/Timeline.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longTitle, longUrl, worstPeople } from "../_shared/worst-case.ts"

// a long title and a link with nowhere to break, "x" for one day, Chinese and Arabic, a bar that
// starts years before the range and ends years after, no dates at all, and a dependency it breaks
const fields: ReadonlyArray<Property> = [
	{
		key: "status",
		label: "Status",
		kind: "select",
		options: [
			{ value: "planned", label: "Planned", tone: "gray" },
			{ value: "building", label: "Waiting for the customer's legal team", tone: "blue" },
			{ value: "shipped", label: "Shipped", tone: "green" },
		],
	},
	{ key: "lead", label: "Lead", kind: "person", options: worstPeople, empty: "No lead" },
	{ key: "start", label: "Start", kind: "date" },
	{ key: "target", label: "Target", kind: "date" },
]

const project = (n: number, title: string, status: string, lead: string | null, start: string | null, target: string | null): Item => ({
	id: `prj-${n}`,
	prefix: `PRJ-${n}`,
	title,
	values: { status, lead, start, target },
})

const records: ReadonlyArray<Item> = [
	project(10482, longTitle, "building", "christopher", "2026-11-16", "2027-02-26"),
	project(2, "x", "planned", "j", "2026-12-07", "2026-12-07"),
	project(10483, longUrl, "building", "aleksandra", "2024-01-01", "2031-12-31"),
	project(10484, "顧客の請求書でPDFの会社名が切れる問題 🧾", "planned", "fox", "2026-12-14", "2027-01-22"),
	project(10485, "إعادة تصميم صفحة الفواتير للعملاء", "shipped", "ngoc-han", "2026-11-02", "2026-11-20"),
	project(10486, germanLabel, "planned", "relay", "2027-01-04", "2027-03-26"),
	project(10487, "No dates yet", "planned", null, null, null),
]

const styles = stylex.create({ frame: { blockSize: 420, inlineSize: "100%" } })

export const TimelineWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Timeline(h, {
			props: {
				label: "Roadmap",
				records,
				fields,
				view: { start: "start", end: "target" },
				colorBy: "status",
				bar: ["lead"],
				from: "2026-11-02",
				to: "2027-03-28",
				scale: "week",
				today: "2026-12-01",
				milestones: [
					{ id: "m1", date: "2026-12-07", label: germanLabel },
					{ id: "m2", date: "2026-12-08", label: "Beta" },
				],
				dependencies: [{ from: "prj-10482", to: "prj-10484" }],
				controls: true,
				locale: "en-US",
			},
		}),
	)

export const example = { title: "Worst case", stage: "fill" }
