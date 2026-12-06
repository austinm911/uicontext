import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AgentPlan, Checklist, type ChecklistItem, type Step } from "../../../../src/AgentPlan.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({
	frame: { display: "grid", gap: space.xl, inlineSize: "min(100%, 38rem)" },
})

// a path with nowhere to break, a result of 1,284 lines, a long refusal, Arabic and Chinese titles
const steps: ReadonlyArray<Step> = [
	{
		id: "path",
		title: "Read packages/billing-platform/src/invoices/international/value-added-tax/reconcileEuropeanUnionInvoiceLineItems.ts",
		status: "succeeded",
		duration: "0.2s",
		input: `{ "path": "packages/billing-platform/src/invoices/international/value-added-tax/reconcileEuropeanUnionInvoiceLineItems.ts", "url": "${longUrl}" }`,
		result: Array.from({ length: 1_284 }, (_, i) => `invoice_${String(i + 1).padStart(5, "0")},€${(i * 13.37).toFixed(2)}`).join("\n"),
	},
	{
		id: "refused",
		title: "Delete 1,284 customer records",
		status: "refused",
		error: "Refused: deleting more than 100 records needs a workspace owner to approve it, and none of the 3 owners has answered in the last 72 hours.",
	},
	{ id: "rtl", title: "البحث في الفواتير غير المدفوعة", status: "running" },
	{ id: "cjk", title: "运行测试", status: "failed", duration: "1h 02m 05s", error: "测试超时。" },
	{ id: "one", title: "X", status: "queued" },
]

const items: ReadonlyArray<ChecklistItem> = [
	{ id: "long", label: longTitle, status: "done" },
	{ id: "rtl", label: "مراجعة الفواتير مع فريق المالية", status: "in-progress" },
	{ id: "short", label: "Ok", status: "not-started" },
]

export const AgentPlanWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Checklist(h, { label: "Plan", items }),
		AgentPlan(h, { key: "steps-worst", label: "Tool calls", steps }),
		AgentPlan(h, { key: "steps-none", label: "No tool calls yet", steps: [] }),
	)

export const example = { title: "Worst case" }
