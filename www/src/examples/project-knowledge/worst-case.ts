import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ProjectKnowledge } from "../../../../src/chat/ProjectKnowledge.ts"
import type { KnowledgeFile } from "../../../../src/domain/Chat.ts"
import { sx } from "../../../../src/Sx.ts"
import { longFile, worstNow } from "../_shared/worst-case.ts"
import { longName } from "../_shared/upload-worst-case.ts"

const styles = stylex.create({ frame: { width: "min(100%, 22rem)" } })

const files: ReadonlyArray<KnowledgeFile> = [
	{ id: "long", name: longName, size: 18_400_000, type: "application/pdf", addedAt: "2026-12-01T11:59:50Z" },
	{ id: "nobreak", name: "northwind_industries_holdings_customer_master_export_2026_11_30_final_FINAL.csv", size: 2 * 1024 * 1024 * 1024, type: "text/csv", addedAt: "2026-11-30T09:00:00Z" },
	{ id: "empty", name: "notes.txt", size: 0, addedAt: "2026-11-02T09:00:00Z" },
	{ id: "ar", name: "سياسة الخصوصية والشروط.pdf", size: 412_000, type: "application/pdf", addedAt: "2025-06-14T09:00:00Z" },
	{ id: "zh", name: "第三季度报告.docx", size: 88_000, addedAt: "2019-03-01T09:00:00Z" },
	{ id: "deck", name: longFile, size: 64_000_000, type: "application/pdf", addedAt: "2026-11-30T16:00:00Z" },
	{ id: "x", name: "x", size: 1, addedAt: "2026-12-01T12:00:00Z" },
	...Array.from({ length: 40 }, (_, i): KnowledgeFile => ({ id: `page-${i}`, name: `Support macro ${i + 1}.md`, size: 1_200 + i * 37, type: "text/markdown", addedAt: "2026-10-01T09:00:00Z" })),
]

// instructions right at the 1,500-character limit, in one paragraph
const instructions = `Answer as the Northwind support team. ${"Always cite the help-center article you used, keep answers under 120 words, and hand billing questions to a person. ".repeat(13)}`.slice(0, 1_500)

// a 115-character name, a file name with no spaces, 2 GB and 0 bytes, Arabic and Chinese names, a
// one-letter name, files added seven years ago, 47 files, full instructions and 1,284 more on the way
export const ProjectKnowledgeWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ProjectKnowledge(h, {
			props: { files, instructions, now: worstNow, label: "Northwind Industries Holdings customer support knowledge", adding: 1_284 },
		}),
	)

export const example = { title: "Worst case" }
