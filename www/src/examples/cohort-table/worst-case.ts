import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Cohort, CohortTable } from "../../../../src/CohortTable.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "min(100%, 56rem)" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

const monthName = (i: number) => `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i % 12]} ${2025 + Math.floor(i / 12)}`

// two years of monthly cohorts: 24 periods wide, sizes in the millions and one cohort of a single customer
const years: ReadonlyArray<Cohort> = Array.from({ length: 24 }, (_, i) => {
	const size = i === 5 ? 1 : i === 9 ? 1_284_000 : 1_000 + i * 37
	return { id: `m${i}`, label: monthName(i), size, values: Array.from({ length: 24 - i }, (_, k) => Math.round(size * 0.92 ** k)) }
})

// long and right-to-left names, a cohort of nobody, and one that hasn't reached its first period yet
const awkward: ReadonlyArray<Cohort> = [
	{ id: "enterprise", label: "Customers on the legacy annual enterprise agreement", size: 48_213, values: [48_213, 47_002, 45_870] },
	{ id: "ar", label: "عملاء الشرق الأوسط", size: 940, values: [940, 512, 0] },
	{ id: "nobody", label: "Week of 2 Mar", size: 0, values: [0, 0] },
	{ id: "new", label: "王秀英", size: 12, values: [] },
]

// Twenty-four periods with millions beside one, awkward names, an empty cohort, and no cohorts at all.
export const CohortTableWorstCase = <M>(h: Html.H<M>) => {
	const item = (key: string, label: string, chart: View.Content<M>) =>
		h.section.key(key).attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children(label), chart)
	const ignore = { RequestedOpen: () => undefined }
	return h.div.attrs(sx(styles.cases)).children(
		item("years", "Two years, millions beside one", CohortTable(h, { key: "years", props: { id: "worst-years", label: "Paying customers by signup month", cohorts: years, noun: "customer", locale: "en-US" }, onEmit: ignore })),
		item("awkward", "Long names, an empty cohort", CohortTable(h, { key: "awkward", props: { id: "worst-awkward", label: "Accounts still active each month", cohorts: awkward, period: "Month", noun: "account", show: "count", locale: "en-US" }, onEmit: ignore })),
		item("none", "No cohorts yet", CohortTable(h, { key: "none", props: { id: "worst-none", label: "Users still active by signup week", cohorts: [], period: "Week", locale: "en-US" }, onEmit: ignore })),
	)
}

export const example = { title: "Worst case" }
