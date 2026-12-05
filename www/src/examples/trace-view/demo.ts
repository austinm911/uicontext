import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { type Span, TraceView } from "../../../../src/TraceView.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

// a support agent answering "Why did my export fail?": it plans, searches the docs, looks up the
// customer's jobs, retries a slow call, and writes the reply
const spans: ReadonlyArray<Span> = [
	{ id: "run", parent: null, name: "answer_ticket #4821", kind: "agent", start: 0, duration: 7420, attributes: { ticket: "4821", customer: "Harborview Supply" } },
	{ id: "plan", parent: "run", name: "plan", kind: "llm", start: 40, duration: 1180, tokens: { input: 1840, output: 212 }, attributes: { model: "large-2", temperature: "0.2" }, input: "Ticket: Every CSV export since Monday comes back empty.\nTools: search_docs, get_jobs, draft_reply", output: "1. Look up the customer's recent export jobs.\n2. Search the docs for empty exports.\n3. Draft a reply." },
	{ id: "jobs", parent: "run", name: "get_jobs", kind: "tool", start: 1260, duration: 2310, status: "error", error: "Timed out after 2000 ms; retried once", attributes: { customer_id: "cus_N8x", limit: "20" } },
	{ id: "jobs-q1", parent: "jobs", name: "SELECT export_jobs", kind: "db", start: 1290, duration: 2010, status: "error", error: "statement timeout", attributes: { rows: "0", index: "none" } },
	{ id: "jobs-q2", parent: "jobs", name: "SELECT export_jobs (retry)", kind: "db", start: 3330, duration: 220, attributes: { rows: "14", index: "export_jobs_customer_idx" } },
	{ id: "docs", parent: "run", name: "search_docs", kind: "retrieval", start: 1270, duration: 640, attributes: { query: "csv export empty", hits: "6" }, output: "Exports skip rows the viewer can't see.\nA filter saved on the view applies to exports too." },
	{ id: "docs-http", parent: "docs", name: "POST /v1/search", kind: "http", start: 1300, duration: 560, attributes: { status: "200" } },
	{ id: "reply", parent: "run", name: "draft_reply", kind: "llm", start: 3600, duration: 3720, tokens: { input: 4120, output: 486 }, attributes: { model: "large-2", stream: "true" }, output: "Hi Ada, your exports are empty because the Invoices view has a saved filter (Status is Draft). Clear it under Filters, or export from All invoices. Sorry for the trouble." },
	{ id: "send", parent: "run", name: "post_internal_note", kind: "tool", start: 7340, duration: 60, attributes: { visibility: "team" } },
]

export const AgentRunTrace = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(TraceView(h, { key: "run", props: { label: "Run for ticket 4821", spans } }))

export const example = { title: "An agent's run", description: "Choose a step to see its details. The failed query is red, and so is every step above it." }
