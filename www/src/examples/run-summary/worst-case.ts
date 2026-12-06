import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type RunReceipt, RunSummary } from "../../../../src/RunSummary.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "Hours of work, long and unbroken lines, Japanese and Arabic, a refused step, a page with a dozen actions and 200 more steps; a long current task; a run with no steps.",
}

const receipts: ReadonlyArray<RunReceipt> = [
	{ id: "url", kind: "browser", text: `Opened ${longUrl}`, actions: ["Navigate to URL", "Wait for the page to load", "Scroll", "Click", "Type in “Benachrichtigungseinstellungen”", "Scroll", "Click", "Take screenshot", "Scroll", "Click", "Fill the form", "Take screenshot"] },
	{ id: "file", kind: "file", text: `Read ${longFile}`, detail: "1,284 pages" },
	{ id: "problem", kind: "connector", text: "Skipped: post the summary to the finance channel", problem: `${longTitle}, and the connector for it isn’t allowed in this workspace` },
	{ id: "ja", kind: "document", text: "請求書テンプレートを更新しました", detail: "第三四半期" },
	{ id: "ar", kind: "mail", text: "أرسل الملخص إلى فريق المالية", detail: "١٢ مستلمًا" },
	{ id: "one", kind: "think", text: "🤔" },
	...Array.from({ length: 200 }, (_, i): RunReceipt => ({ id: `s${i}`, kind: "sheet", text: `Read invoices-${i + 1}.xlsx`, detail: "9,100 rows" })),
]

const styles = stylex.create({ frame: { display: "flex", flexDirection: "column", gap: space.xl, width: "min(100%, 36rem)" } })

export const RunSummaryWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		RunSummary(h, { seconds: 15_942, running: false, receipts, open: true }),
		RunSummary(h, { seconds: 359_999, running: true, current: `Reading ${longUrl}`, receipts: receipts.slice(0, 2) }),
		RunSummary(h, { seconds: 0, running: false, receipts: [], open: true }),
	)
