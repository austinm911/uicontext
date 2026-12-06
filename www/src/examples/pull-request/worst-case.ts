import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PullRequestCard, type PullRequestCheck } from "../../../../src/PullRequest.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { christopher, germanLabel, longTitle } from "../_shared/worst-data.ts"

// A title as long as a sentence on branches with nowhere to break, a change in the millions, 24
// checks with long names, reviewers with the longest names and a conflict; then one with nothing but
// a one-letter title, and one in Arabic and Chinese.

const styles = stylex.create({ column: { display: "flex", flexDirection: "column", gap: space.lg, inlineSize: "min(100%, 40rem)" } })

const checks: ReadonlyArray<PullRequestCheck> = [
	{ name: "integration tests / billing / invoice-pdf-rendering-with-long-company-names (ubuntu-latest, node 22)", status: "failed", description: "1,284 tests failed", required: true, href: "#checks" },
	{ name: germanLabel, status: "pending", description: "Waiting for a runner" },
	{ name: "lint", status: "skipped" },
	...Array.from({ length: 21 }, (_, i): PullRequestCheck => ({ name: `shard ${i + 1} of 21`, status: "passed" })),
]

export const PullRequestWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		PullRequestCard(h, {
			key: "long",
			props: {
				id: "10482",
				agentId: "pr-worst-long",
				title: longTitle,
				number: "#10482",
				repository: "northwind-industries-holdings/billing-and-invoicing-platform",
				head: "agent/fix-invoice-pdf-company-name-truncation-when-legal-entity-has-registration-number",
				base: "release/2026-12-hotfix",
				state: "open",
				diff: { additions: 1_284_903, deletions: 976_412, files: 10_000 },
				checks,
				review: { state: "changes", text: `${christopher.name} requested changes` },
				reviewers: [
					{ name: christopher.name, state: "changes", required: true },
					{ name: "Aleksandra Wiśniewska-Kowalczyk", state: "approved" },
					{ name: "王秀英", state: "commented" },
					{ name: "J", state: "pending", required: true },
				],
				requiredApprovals: 2,
				mergeable: "conflicts",
				attribution: "Opened by the Relay Customer Escalations Assistant for Konstantin Oberhauser-Wettstein",
				note: "The auto-reviewer would ask for changes: 3 files touch the invoice template.",
				can: ["review", "merge", "rerun"],
			},
		}),
		PullRequestCard(h, { key: "bare", props: { id: "x", agentId: "pr-worst-bare", title: "x", state: "draft", can: [] } }),
		PullRequestCard(h, {
			key: "i18n",
			props: {
				id: "7",
				agentId: "pr-worst-i18n",
				title: "إصلاح اسم الشركة في الفاتورة · 修复发票上的公司名称 🧾",
				number: "#7",
				repository: "acme/web",
				state: "merged",
				reason: "Merged into main by 王秀英 on 4 March 2019.",
				diff: { additions: 1, deletions: 0, files: 1 },
				can: [],
			},
		}),
	)

export const example = { title: "Worst case" }
