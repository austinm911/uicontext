import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Citation } from "../../../../src/Cite.ts"
import { Summary } from "../../../../src/Summary.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, longFile, longTitle, longUrl, worstNow } from "../_shared/worst-data.ts"

const styles = stylex.create({ column: { display: "grid", gap: space.lg, inlineSize: "min(100%, 36rem)" } })

// twelve sources: a long title, a link with nowhere to break, Chinese, Arabic, one deleted, one with
// no link or snippet
const sources: ReadonlyArray<Citation> = [
	{ id: "s1", label: "1", title: longTitle, source: "#customer-escalations-and-billing-operations", kind: "message", href: "#s1", snippet: "Every failure is a company name longer than 60 characters." },
	{ id: "s2", label: "2", title: longUrl, source: "example.com", kind: "web", href: longUrl },
	{ id: "s3", label: "3", title: longFile, source: "Drive", kind: "file", href: "#s3" },
	{ id: "s4", label: "4", title: "王秀英さんのコメント", source: "PAY-412", kind: "comment", href: "#s4", snippet: "請求書の会社名が途中で切れています。" },
	{ id: "s5", label: "5", title: "تعليق نور الهدى", source: "PAY-412", kind: "comment", href: "#s5", snippet: "الاسم مقطوع في الفاتورة." },
	{ id: "s6", label: "6", title: "Ben's deleted message", source: "#deploys", kind: "message", unavailable: true },
	{ id: "s7", label: "7", title: "J" },
	...Array.from({ length: 5 }, (_, i): Citation => ({ id: `s${i + 8}`, label: String(i + 8), title: `Invoice NWI-${4410 + i}`, source: "Ledger", kind: "row", href: `#s${i + 8}` })),
]

const text = [
	`Invoice PDFs cut off company names whose legal entity includes a registration number [1][3]. It started with the template change linked in the thread: ${longUrl} [2].`,
	"Customers in Japan and Egypt see it most, because their registered names run longest [4][5]. Ben's fix was in a message that's since been deleted [6].",
	"Twelve invoices are affected so far [8][9][10][11][12]. Nobody has replied to J's question [7]. ".repeat(6).trim(),
].join("\n\n")

// a long summary with many sources, out of date with a long reason; then one with nothing to say, and
// one refused with a long notice
export const AiSummaryWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		Summary(h, {
			key: "long",
			props: {
				id: "worst",
				agentId: "summary-worst",
				title: `Summary of ${longTitle}`,
				status: "succeeded",
				text,
				sources,
				stale: true,
				staleReason: "1,284 new comments, 12 edits and 3 new attachments since it was written",
				generatedAt: "2025-01-01T00:00:00Z",
				now: worstNow,
				attribution: { action: "Written", actor: bot, onBehalfOf: aleksandra, via: "#customer-escalations-and-billing-operations" },
				usage: "Uses 12 credits",
				collapseAfter: 400,
			},
		}),
		Summary(h, { key: "empty", props: { id: "empty", agentId: "summary-worst-empty", title: "Summary", status: "empty", text: "", sources: [], notice: "Nothing to summarize: the thread has no replies yet." } }),
		Summary(h, {
			key: "refused",
			props: {
				id: "refused",
				agentId: "summary-worst-refused",
				title: "Zusammenfassung der Benachrichtigungseinstellungen",
				status: "refused",
				text: "",
				sources: [],
				notice: "Your workspace has used all 10,000 credits for December. An admin can buy more, or summaries come back on January 1.",
			},
		}),
	)

export const example = { title: "Worst case" }
