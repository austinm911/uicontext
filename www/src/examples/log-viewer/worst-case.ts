import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { LogViewer, type LogLine } from "../../../../src/LogViewer.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longEmail, longUrl } from "../_shared/worst-data.ts"

// 10,000 lines, of which the newest 2,000 draw; a token and a URL with nowhere to break, a source
// name too long for its column, Arabic and Chinese messages, a stack trace, a line with no source and
// an empty message. Below it, a log with nothing yet.

const styles = stylex.create({ wrap: { display: "grid", gap: space.lg, inlineSize: "100%" } })

const start = Date.parse("2026-12-01T11:00:00.000Z")
const at = (i: number) => new Date(start + i * 331).toISOString()

const odd: ReadonlyArray<Omit<LogLine, "id" | "time">> = [
	{ level: "error", source: "billing-reconciliation-worker-eu-central-1-7f9c", message: `Callback ${longUrl} refused: 403 for ${longEmail}` },
	{ level: "warn", source: "api", message: "token=eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ3b3Jrc3BhY2UtYWNtZSJ9.c2lnbmF0dXJlLXRoYXQtbmV2ZXItZW5kcw expires in 0s" },
	{ level: "info", source: "i18n", message: "تم إرسال الفاتورة إلى شركة نورثويند" },
	{ level: "info", source: "i18n", message: "发票已发送给王秀英 🧾" },
	{ level: "error", message: "Unhandled rejection: ledger timeout after 30000ms\n    at LedgerClient.post (ledger.ts:88)\n    at sendInvoice (invoices.ts:214)\n    at processQueue (queue.ts:1284)" },
	{ level: "debug", source: "x", message: "" },
]

const lines: ReadonlyArray<LogLine> = Array.from({ length: 10_000 }, (_, i) => {
	const special = i >= 10_000 - odd.length ? odd[i - (10_000 - odd.length)] : undefined
	if (special !== undefined) return { id: String(i), time: at(i), ...special }
	return { id: String(i), time: at(i), level: i % 7 === 0 ? "debug" : "info", source: `api-${i % 3}`, message: `GET /v1/invoices?page=${i} 200 in ${12 + ((i * 7) % 180)}ms` }
})

export const LogViewerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		LogViewer(h, { key: "busy", props: { label: "Billing worker log", lines, live: true, timeZone: "UTC", maxHeight: 360 } }),
		LogViewer(h, { key: "empty", props: { label: "Nightly export log", lines: [], timeZone: "UTC", maxHeight: 120 } }),
	)

export const example = { title: "Worst case" }
