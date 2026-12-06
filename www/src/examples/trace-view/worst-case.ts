import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { type Span, TraceView } from "../../../../src/TraceView.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl } from "../_shared/worst-case.ts"

export const example = {
	title: "Worst case",
	description: "A run of four hours with a long step name, an unbroken URL, other scripts, a step of 0 ms, a failure with no reason, millions of tokens and 200 retries; then an empty trace.",
}

const longName = "summarize_customer_escalation_thread_and_draft_reply_for_enterprise_accounts_with_legal_review"

const retries: ReadonlyArray<Span> = Array.from({ length: 200 }, (_, i): Span =>
	({ id: `poll-${i}`, parent: "poll", name: `GET /v1/jobs/9f8e7d6c (attempt ${i + 1})`, kind: "http", start: 60_000 + i * 60_000, duration: 1_200, status: i === 199 ? "ok" : "error", error: "503 Service Unavailable" }))

const spans: ReadonlyArray<Span> = [
	{ id: "run", parent: null, name: longName, kind: "agent", start: 0, duration: 14_400_000, attributes: { ticket: "10284", customer: "Aleksandra Wiśniewska-Kowalczyk" } },
	{
		id: "plan", parent: "run", name: "plan", kind: "llm", start: 20, duration: 98_000, tokens: { input: 1_048_576, output: 65_536 },
		attributes: { model: "Quill 4 Extended Reasoning (1M context, preview)", prompt_cache_key: "9f8e7d6c5b4a39281706f5e4d3c2b1a09f8e7d6c5b4a39281706f5e4d3c2b1a0" },
		input: longTitle, output: "",
	},
	{ id: "fetch", parent: "run", name: "fetch_page", kind: "http", start: 98_100, duration: 0, attributes: { url: longUrl } },
	{ id: "search", parent: "run", name: "検索_ドキュメント", kind: "retrieval", start: 98_200, duration: 640, attributes: { query: "請求書が空になる" }, output: "エクスポートは表示できない行を省きます。" },
	{ id: "rtl", parent: "run", name: "البحث_في_الفواتير", kind: "db", start: 99_000, duration: 2_010, status: "error" },
	{ id: "poll", parent: "run", name: "wait_for_export", kind: "tool", start: 60_000, duration: 12_001_200, status: "error", error: "Gave up after 200 attempts" },
	...retries,
]

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "100%" } })

export const TraceViewWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		TraceView(h, { key: "long", props: { label: "Run 10284", spans } }),
		TraceView(h, { key: "empty", props: { label: "Run 1", spans: [] } }),
	)
