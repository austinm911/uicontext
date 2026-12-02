import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PullRequestCard } from "../../../../src/kit/PullRequest.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A pull request's life: a draft waiting to be marked ready, one being opened, merged, closed, and
// one the agent wasn't allowed to open.

const styles = stylex.create({ column: { display: "flex", flexDirection: "column", gap: space.lg, inlineSize: "min(100%, 40rem)" } })

export const PullRequestStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		PullRequestCard(h, {
			key: "draft",
			props: {
				id: "493",
				agentId: "pr-draft",
				title: "Add a CSV export to the reports page",
				number: "#493",
				repository: "northwind/reports",
				head: "agent/csv-export",
				base: "main",
				state: "draft",
				diff: { additions: 86, deletions: 4, files: 4 },
				checks: [{ name: "unit tests", status: "passed" }],
				review: { state: "none" },
				attribution: "Opened by the agent for Maya Chen",
				reviewLabel: "Mark ready for review",
				can: ["review"],
			},
		}),
		PullRequestCard(h, {
			key: "pending",
			props: { id: "new", agentId: "pr-opening", title: "Fix the timezone in weekly digests", repository: "northwind/digest", head: "agent/digest-tz", base: "main", state: "pending", can: [] },
		}),
		PullRequestCard(h, {
			key: "merged",
			props: {
				id: "479",
				agentId: "pr-merged",
				title: "Add the company size to new contacts",
				number: "#479",
				repository: "northwind/leads",
				head: "agent/company-size",
				base: "main",
				state: "merged",
				reason: "Merged into main by Grace Liu on Nov 28.",
				diff: { additions: 118, deletions: 12, files: 6 },
				review: { state: "approved", text: "Grace Liu approved" },
				can: [],
			},
		}),
		PullRequestCard(h, {
			key: "closed",
			props: {
				id: "471",
				agentId: "pr-closed",
				title: "Cache the pricing table",
				number: "#471",
				repository: "northwind/billing",
				state: "closed",
				reason: "Closed by Theo Robinson: the pricing service caches it now.",
				can: [],
			},
		}),
		PullRequestCard(h, {
			key: "refused",
			props: {
				id: "x",
				agentId: "pr-refused",
				title: "Bump the payment library",
				repository: "northwind/payments",
				state: "refused",
				reason: "This repository isn't granted to the agent. An admin can grant it in Settings.",
				can: [],
			},
		}),
	)

export const example = {
	title: "Draft, merged, closed and refused",
	description: "`state` follows the pull request on the code host; `reason` says why it closed, how it merged, or why the agent couldn't open it.",
	order: 2,
}
