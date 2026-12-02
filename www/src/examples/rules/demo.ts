import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Outcome, accepted, pending, refused } from "../../../../src/domain/Outcome.ts"
import { ToolRule, ToolRules } from "../../../../src/kit/Rules.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 44rem)" },
})

// What a coding agent may do with the code host and the shell, set for one repository. The
// organization asks before opening pull requests, and blocks force pushes outright.
const tools: ReadonlyArray<ToolRule> = [
	{ id: "read-code", name: "Read code and history", description: "Files, commits and blame", mode: "allow" },
	{ id: "read-issues", name: "Read issues", mode: "allow" },
	{ id: "comment", name: "Comment on issues and pull requests", mode: "allow", inherited: { mode: "ask", from: "Organization" } },
	{ id: "branch", name: "Create branches", mode: "allow" },
	{ id: "push", name: "Push to its own branches", mode: "allow" },
	{ id: "open-pr", name: "Open pull requests", inherited: { mode: "ask", from: "Organization" } },
	{ id: "merge", name: "Merge pull requests", mode: "ask" },
	{ id: "force-push", name: "Force push", mode: "block", lockedReason: "Blocked by your organization" },
	{ id: "delete-branch", name: "Delete branches", mode: "ask" },
	{ id: "install", name: "Install dependencies", mode: "allow", unavailable: { block: "Sessions need it to set up" } },
	{ id: "run-tests", name: "Run tests", mode: "allow" },
	{ id: "network", name: "Reach the internet", description: "Package registries are always allowed", mode: "ask" },
	{ id: "secrets", name: "Read repository secrets", mode: "block" },
]

const Message = UiSchema.TaggedEnum({
	RequestedToolMode: { id: Schema.String, mode: Schema.String },
	RequestedToolReset: { id: Schema.String },
	CompletedSave: { id: Schema.String, mode: Schema.NullOr(Schema.String) },
})

// stands in for the server: it saves in 600ms, but only admins may let the agent delete branches
// or read secrets without asking
const SaveRule = Command.make("Example.SaveRule", { args: { id: Schema.String, mode: Schema.NullOr(Schema.String) } }, ({ id, mode }) =>
	Effect.sleep("600 millis").pipe(Effect.as(Message.CompletedSave({ id, mode }))),
)
const adminOnly = new Set(["delete-branch", "secrets"])

export const RepositoryRules = Html.component({
	name: "RepositoryRules",
	model: Schema.Struct({ tools: Schema.Array(ToolRule), outcomes: Schema.Array(Outcome) }),
	message: Message,
}).make({
	init: () => ({ tools, outcomes: [] }),
	update: {
		RequestedToolMode: ($, { id, mode }) =>
			$.evolve({ outcomes: (all) => [...all.filter((o) => o.request !== id), pending(id)] }).run(SaveRule.make({ id, mode })),
		RequestedToolReset: ($, { id }) =>
			$.evolve({ outcomes: (all) => [...all.filter((o) => o.request !== id), pending(id)] }).run(SaveRule.make({ id, mode: null })),
		CompletedSave: ($, { id, mode }) => {
			const others = $.model.outcomes.filter((o) => o.request !== id)
			if (mode === "allow" && adminOnly.has(id)) {
				return $.evolve({ outcomes: [...others, refused(id, "Only admins can let the agent do this without asking.")] })
			}
			return $.evolve({
				outcomes: [...others, accepted(id)],
				tools: (all) =>
					all.map((t) => {
						if (t.id !== id) return t
						const { mode: _, ...rest } = t
						return mode === null ? rest : { ...rest, mode }
					}),
			})
		},
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			ToolRules(h, {
				props: {
					agentId: "rules-repository",
					label: "checkout-web",
					description: "What the coding agent may do in this repository without asking.",
					rules: model.tools,
					can: ["edit"],
					outcomes: model.outcomes,
					note: "Pushing to main always asks, whatever is set here.",
				},
				onEmit: {
					RequestedMode: ({ id, mode }) => Message.RequestedToolMode({ id, mode }),
					RequestedReset: ({ id }) => Message.RequestedToolReset({ id }),
				},
			}),
		),
})

export const example = {
	title: "A coding agent's tools",
	description:
		"Each tool asks first, is allowed, or is blocked. Rows say where an inherited mode comes from, and a locked row says why. Try allowing Delete branches: the server refuses.",
}
