import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { PullRequestCard, type PullRequestCheck } from "../../../../src/kit/PullRequest.ts"

const Message = UiSchema.TaggedEnum({ RequestedMerge: {} })

// the app owns the pull request; the card asks to merge and shows the answer through `outcome`
export const PullRequest = (h: Html.H<typeof Message.Type>, checks: ReadonlyArray<PullRequestCheck>, outcome: Outcome | null) =>
	PullRequestCard(h, {
		props: {
			id: "482",
			title: "Handle leads without an email domain",
			number: "#482",
			head: "agent/fix-missing-domain",
			base: "main",
			state: "open",
			checks,
			requiredApprovals: 1,
			reviewers: [{ name: "Grace Liu", state: "approved" }],
			can: ["merge"],
			outcome,
		},
		onEmit: { RequestedMerge: () => Message.RequestedMerge(), RequestedReview: () => undefined, RequestedRerun: () => undefined },
	})
