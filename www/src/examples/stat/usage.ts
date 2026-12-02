import type { Html } from "@effect/ui/html"
import { Stat } from "../../../../src/charts/Stat.ts"

export const RevenueStat = <M>(h: Html.H<M>, mrr: number, change: number, trend: ReadonlyArray<number>) =>
	Stat(h, {
		label: "Recurring revenue",
		value: mrr,
		format: { style: "currency", currency: "USD" },
		change: { value: change, period: "vs last month" },
		trend,
	})
