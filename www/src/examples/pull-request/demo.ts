import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { PullRequestCard, PullRequestCheck } from "../../../../src/PullRequest.ts"
import { sx } from "../../../../src/Sx.ts"
import { only } from "../../../../src/Emit.ts"

// A pull request an agent opened: one check failed, so it can't merge yet. Re-run the check; once it
// passes, Merge is on. Two Commands stand in for the code host.

const styles = stylex.create({ column: { inlineSize: "min(100%, 40rem)" } })

const Message = UiSchema.TaggedEnum({
	RequestedRerun: { check: Schema.String },
	CompletedRerun: { check: Schema.String },
	RequestedMerge: {},
	CompletedMerge: {},
})

const Rerun = Command.make("Example.Rerun", { args: { check: Schema.String } }, ({ check }) =>
	Effect.sleep("1500 millis").pipe(Effect.as(Message.CompletedRerun({ check }))))
const Merge = Command.make("Example.Merge", {}, () => Effect.sleep("1200 millis").pipe(Effect.as(Message.CompletedMerge())))

export const AgentPullRequest = Html.component({
	name: "AgentPullRequest",
	model: Schema.Struct({
		checks: Schema.Array(PullRequestCheck),
		merged: Schema.Boolean,
		outcome: Schema.NullOr(Outcome),
	}),
	message: Message,
}).make({
	init: () => ({
		checks: [
			{ name: "unit tests", status: "passed" as const, required: true },
			{ name: "lint", status: "failed" as const, required: true, description: "2 problems in src/leads/domain.ts", href: "#lint" },
			{ name: "type check", status: "passed" as const, required: true },
			{ name: "preview deploy", status: "skipped" as const, description: "Only for changes to the web app" },
		],
		merged: false,
		outcome: null,
	}),
	update: {
		RequestedRerun: ($, { check }) =>
			$.evolve({
				outcome: { _tag: "Pending", request: `rerun:${check}` },
				checks: (cs) => cs.map((c) => (c.name === check ? { name: c.name, status: "pending" as const, required: true, description: "Running…" } : c)),
			}).run(Rerun.make({ check })),
		CompletedRerun: ($, { check }) =>
			$.evolve({
				outcome: { _tag: "Accepted", request: `rerun:${check}` },
				checks: (cs) => cs.map((c) => (c.name === check ? { name: c.name, status: "passed" as const, required: true } : c)),
			}),
		RequestedMerge: ($) => $.evolve({ outcome: { _tag: "Pending", request: "merge" } }).run(Merge.make()),
		CompletedMerge: ($) => $.evolve({ merged: true, outcome: { _tag: "Accepted", request: "merge" } }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.column)).children(
			PullRequestCard(h, {
				props: {
					id: "482",
					agentId: "pr-demo",
					title: "Handle leads without an email domain",
					number: "#482",
					href: "#pr-482",
					repository: "northwind/leads",
					head: "agent/fix-missing-domain",
					base: "main",
					state: model.merged ? "merged" : "open",
					...(model.merged ? { reason: "Merged into main just now." } : {}),
					diff: { additions: 42, deletions: 7, files: 3 },
					checks: model.checks,
					review: { state: "approved", text: "Grace Liu approved" },
					reviewers: [
						{ name: "Grace Liu", state: "approved", required: true },
						{ name: "Priya Nair", state: "commented" },
					],
					requiredApprovals: 1,
					mergeable: "clean",
					mergeLabel: "Squash and merge",
					attribution: "Opened by the agent for Ada Lovelace",
					owner: { label: "Session: leads without a domain", href: "#session" },
					can: ["merge", "rerun"],
					outcome: model.outcome,
				},
				onEmit: only({
					RequestedRerun: ({ check }) => Message.RequestedRerun({ check }),
					RequestedMerge: () => Message.RequestedMerge(),
				}),
			}),
		),
})

export const example = { title: "Checks, reviews and merging" }
