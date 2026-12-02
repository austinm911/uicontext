import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PullRequestCard } from "../../../../src/kit/PullRequest.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// Why it can't merge, most serious first: conflicts, failed and running checks, requested changes
// and missing approvals. A refused merge says what the code host answered.

const styles = stylex.create({ column: { display: "flex", flexDirection: "column", gap: space.lg, inlineSize: "min(100%, 40rem)" } })

export const BlockedPullRequests = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		PullRequestCard(h, {
			key: "conflicts",
			props: {
				id: "490",
				agentId: "pr-blocked",
				title: "Move invoices to the new ledger",
				number: "#490",
				repository: "northwind/billing",
				head: "ledger-v2",
				base: "main",
				state: "open",
				diff: { additions: 1204, deletions: 388, files: 31 },
				checks: [
					{ name: "unit tests", status: "failed", required: true, description: "3 of 412 failed" },
					{ name: "integration", status: "pending", required: true },
					{ name: "lint", status: "passed", required: true },
				],
				reviewers: [
					{ name: "Theo Robinson", state: "changes" },
					{ name: "Maya Chen", state: "pending", required: true },
				],
				requiredApprovals: 2,
				mergeable: "conflicts",
				can: ["merge", "rerun"],
			},
		}),
		PullRequestCard(h, {
			key: "refused",
			props: {
				id: "487",
				agentId: "pr-refused-merge",
				title: "Retry webhook deliveries with backoff",
				number: "#487",
				repository: "northwind/hooks",
				head: "retry-backoff",
				base: "main",
				state: "open",
				checks: [{ name: "unit tests", status: "passed" }],
				reviewers: [{ name: "Grace Liu", state: "approved" }],
				requiredApprovals: 1,
				mergeable: "clean",
				can: ["merge"],
				outcome: { _tag: "Refused", request: "merge", reason: "main moved while this was merging. Update the branch and try again." },
			},
		}),
	)

export const example = {
	title: "What blocks a merge",
	description: "The merge box lists what stands in the way, from `mergeable`, `checks`, `reviewers` and `requiredApprovals`; Merge stays off until nothing does.",
	order: 1,
}
