import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Stat } from "../../../../src/charts/Stat.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: space.lg, inlineSize: "100%" },
})

const usd = { style: "currency", currency: "USD" } as const

// No value yet, billions with a 1,284% jump, below zero, no change, a long label, and a trend with nothing in it.
export const StatWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Stat(h, { label: "Recurring revenue", value: null, format: usd, change: { value: 0.084, period: "vs October" }, trend: [null, null, null] }),
		Stat(h, { label: "Requests served", value: 48_213_904_117, format: { style: "compact" }, change: { value: 12.84, period: "vs the same week last year" }, trend: [1, 2, 3, 48_213_904_117] }),
		Stat(h, { label: "Net revenue after refunds, chargebacks and credits on the legacy annual enterprise agreement", value: -12_400_000_000, format: usd, change: { value: -1.4, period: "vs the quarter before" } }),
		Stat(h, { label: "Benachrichtigungseinstellungen", value: 0, change: { value: 0, period: "vs gestern" }, trend: [0, 0, 0, 0] }),
		Stat(h, { label: "王秀英", value: 1, change: { value: 1_284, period: "vs last week", as: "absolute" }, good: "down", trend: [1] }),
		Stat(h, { label: "الإيرادات", value: 9_876_543.21, format: { style: "currency", currency: "EGP" }, change: { value: -0.12, period: "مقارنة بالشهر الماضي" }, locale: "ar-EG" }),
	)

export const example = { title: "Worst case" }
