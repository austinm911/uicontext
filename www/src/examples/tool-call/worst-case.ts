import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Citation } from "../../../../src/Cite.ts"
import { type ToolCall, ToolCallRow, ToolCalls } from "../../../../src/ToolCall.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" } })

// 1,284 sources, one of them gone; a long title and a URL with nowhere to break
const sources: ReadonlyArray<Citation> = [
	{ id: "long", label: "1", title: longTitle, href: longUrl, source: "northwind-industries-holdings.example.com" },
	{ id: "gone", label: "2", title: longFile, source: "Drive", unavailable: true },
	{ id: "rtl", label: "3", title: "تقرير الفواتير الربع سنوي", href: "https://example.com/ar/reports", source: "example.com" },
	...Array.from({ length: 1281 }, (_, i): Citation => ({
		id: `s${i + 4}`,
		label: String(i + 4),
		title: `Invoice ${10_000 + i}`,
		href: `https://example.com/invoices/${10_000 + i}`,
		source: "example.com",
	})),
]

const calls: ReadonlyArray<ToolCall> = [
	{ id: "many", tool: "web", title: "Read 1,284 pages", status: "succeeded", sources, duration: "12m 04s" },
	{
		id: "failed",
		tool: "code",
		title: "Ran reconcileEuropeanUnionInvoiceLineItemsAgainstLedger()",
		status: "failed",
		input: `{ "ledger": "${longUrl}" }`,
		error: "The ledger answered 503 Service Unavailable three times in a row, so nothing was reconciled.",
	},
	{ id: "cjk", tool: "files", title: "搜索了共享文件", status: "succeeded", summary: "0 个结果" },
	{ id: "custom", tool: "Northwind Customer Relationship Database", title: "Looked up 1 account", status: "refused", error: "No access." },
]

export const ToolCallWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ToolCalls(h, { calls, key: "worst" }),
		ToolCallRow(
			h,
			{ id: "live", tool: "mail", title: "Searched messages", active: "جارٍ البحث في رسائل البريد الإلكتروني الواردة من العملاء", status: "running" },
			{ key: "worst-live" },
		),
	)

export const example = { title: "Worst case" }
