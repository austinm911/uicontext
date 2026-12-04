import { Schema } from "effect"
import { CheckRun, checksSummary } from "../../../kit/Checks.ts"
import { DiffSide } from "../../../kit/Diff.ts"
import { ReviewComment } from "../../../kit/DiffReview.ts"
import { changeCount, sumChanges } from "../../../kit/DiffStat.ts"
import { TerminalEntry } from "../../../kit/Shell.ts"
import { ToolCall } from "../../../kit/ToolCallGroup.ts"
import type { WorkspaceStatus } from "../../../kit/WorkspaceList.ts"

// The agent studio's nouns. A repository holds workspaces; a workspace is one agent on one task, in
// its own branch and worktree: its conversation (turns of tool calls and answers), the files it
// changed, the comments a person left on them, its terminal and dev server, and the pull request it
// opened with that pull request's checks.

/** Models an agent can run on. With a provider connected, this comes from it. */
export const models = [
	{ id: "quill-4", name: "Quill 4", price: { input: 3, output: 15 } },
	{ id: "quill-4-deep", name: "Quill 4 Deep", price: { input: 15, output: 75 } },
	{ id: "ember-pro", name: "Ember Pro", price: { input: 2.5, output: 10 } },
] as const
export const Model = Schema.Literals(["quill-4", "quill-4-deep", "ember-pro"])
export type Model = typeof Model.Type
export const modelName = (id: string) => models.find((m) => m.id === id)?.name ?? id

/** How hard the agent thinks before it acts: more effort, more tokens. */
export const Effort = Schema.Literals(["low", "medium", "high"])
export type Effort = typeof Effort.Type
export const effortName: Record<Effort, string> = { low: "Low", medium: "Medium", high: "High" }

/** Code changes files; Ask only reads and answers. */
export const Mode = Schema.Literals(["code", "ask"])
export type Mode = typeof Mode.Type

export const Repo = Schema.Struct({
	id: Schema.String,
	/** "fieldwork/web" */
	name: Schema.String,
	base: Schema.String,
	branches: Schema.Array(Schema.String),
	/** what runs in a new worktree before the agent starts */
	setup: Schema.Array(Schema.String),
})
export type Repo = typeof Repo.Type

/** A file in the workspace's worktree. `before` is the base branch's text; null for a new file. */
export const WorkspaceFile = Schema.Struct({ path: Schema.String, before: Schema.NullOr(Schema.String), after: Schema.String })
export type WorkspaceFile = typeof WorkspaceFile.Type

export const TurnItem = Schema.Union([
	Schema.TaggedStruct("Text", { id: Schema.String, body: Schema.String }),
	Schema.TaggedStruct("Tools", { id: Schema.String, calls: Schema.Array(ToolCall) }),
])
export type TurnItem = typeof TurnItem.Type

/** One ask and what the agent did with it. */
export const Turn = Schema.Struct({
	id: Schema.String,
	/** what the person wrote; a review lists its comments */
	prompt: Schema.String,
	mode: Mode,
	/** the review comments this turn answers */
	comments: Schema.optional(Schema.Number),
	items: Schema.Array(TurnItem),
	state: Schema.Literals(["running", "done", "stopped", "failed"]),
	startedAt: Schema.String,
	endedAt: Schema.NullOr(Schema.String),
	model: Model,
	tokens: Schema.Number,
	cost: Schema.Number,
})
export type Turn = typeof Turn.Type

/** An action the agent won't take until a person answers. */
export const Gate = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	command: Schema.String,
	reason: Schema.String,
})
export type Gate = typeof Gate.Type

export const PullRequest = Schema.Struct({
	number: Schema.Number,
	title: Schema.String,
	state: Schema.Literals(["draft", "open", "merged", "closed"]),
	checks: Schema.Array(CheckRun),
	autoFix: Schema.Boolean,
	autoMerge: Schema.Boolean,
	mergedAt: Schema.optional(Schema.String),
})
export type PullRequest = typeof PullRequest.Type

export const SetupStep = Schema.Struct({ command: Schema.String, state: Schema.Literals(["queued", "running", "done", "failed"]), duration: Schema.optional(Schema.Number) })
export type SetupStep = typeof SetupStep.Type

/** A page the workspace's dev server shows, for the browser pane. */
export const Preview = Schema.Struct({ url: Schema.String, title: Schema.String, image: Schema.String })
export type Preview = typeof Preview.Type

export const Workspace = Schema.Struct({
	id: Schema.String,
	repo: Schema.String,
	title: Schema.String,
	branch: Schema.String,
	base: Schema.String,
	createdAt: Schema.String,
	updatedAt: Schema.String,
	model: Model,
	effort: Effort,
	setup: Schema.Array(SetupStep),
	turns: Schema.Array(Turn),
	gate: Schema.NullOr(Gate),
	files: Schema.Array(WorkspaceFile),
	comments: Schema.Array(ReviewComment),
	terminal: Schema.Array(TerminalEntry),
	preview: Schema.NullOr(Preview),
	pullRequest: Schema.NullOr(PullRequest),
	/** commits on the base since the branch left it, and files both changed */
	behind: Schema.Number,
	conflicts: Schema.Array(Schema.String),
	/** messages the person sent while the agent worked, in order: each starts a turn when the last ends */
	queued: Schema.Array(Schema.String),
	/** the agent did something the person hasn't seen */
	unread: Schema.Boolean,
	archived: Schema.Boolean,
})
export type Workspace = typeof Workspace.Type

export class WorkspaceNotFound extends Schema.TaggedError<WorkspaceNotFound>()("WorkspaceNotFound", { id: Schema.String }) {}

/** The runner refused a request: `reason` is the sentence to show. */
export class WorkspaceRefused extends Schema.TaggedError<WorkspaceRefused>()("WorkspaceRefused", { reason: Schema.String }) {}

export const CommentRef = Schema.Struct({ path: Schema.String, side: DiffSide, line: Schema.Number })

/** The files the agent changed, against the base. */
export const changedFiles = (w: Workspace) => w.files.filter((f) => f.before !== f.after)

/** Each changed file's lines added and removed. */
export const fileStats = (w: Workspace) =>
	changedFiles(w).map((f) => ({ path: f.path, ...changeCount(f.before ?? "", f.after), status: f.before === null ? "added" as const : "modified" as const }))

export const diffSize = (w: Workspace) => sumChanges(fileStats(w))

export const running = (w: Workspace) => w.turns.at(-1)?.state === "running" || w.setup.some((s) => s.state === "running" || s.state === "queued")

/** Where a workspace stands, for its row and its header. */
export const statusOf = (w: Workspace): WorkspaceStatus => {
	if (w.setup.some((s) => s.state === "running" || s.state === "queued")) return "setup"
	if (w.gate !== null) return "waiting"
	if (w.turns.at(-1)?.state === "running") return "running"
	const pr = w.pullRequest
	if (pr?.state === "merged") return "merged"
	if (w.conflicts.length > 0) return "conflicts"
	if (pr !== null && pr.state !== "closed") {
		const { state } = checksSummary(pr.checks)
		if (state === "failed") return "failed"
		if (state === "pending") return "checks"
		if (pr.state === "open") return "ready"
	}
	if (w.turns.at(-1)?.state === "stopped") return "stopped"
	return "idle"
}

/** The tool call running right now, if any. */
export const currentCall = (w: Workspace) => {
	const turn = w.turns.at(-1)
	if (turn?.state !== "running") return undefined
	for (const item of [...turn.items].reverse()) if (item._tag === "Tools") return item.calls.find((c) => c.status === "running")
	return undefined
}

/** Tokens and cost across every turn. */
export const usageOf = (w: Workspace) => w.turns.reduce((sum, t) => ({ tokens: sum.tokens + t.tokens, cost: sum.cost + t.cost }), { tokens: 0, cost: 0 })

/** The person using the app. With sign-in, this comes from the session. */
export const me = { id: "rohan", name: "Rohan Mehta", meta: "Fieldwork" } as const

/** A plan's monthly budget, for the usage page. */
export const budget = { dollars: 400, resets: "2026-12-31" } as const
