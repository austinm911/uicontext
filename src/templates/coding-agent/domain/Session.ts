import { Schema } from "effect"
import { Actor } from "../../../domain/Actor.ts"
import { RunStatus } from "../../../domain/Run.ts"
import { PullRequestCheck } from "../../../kit/PullRequest.ts"
import { TerminalEntry } from "../../../kit/Shell.ts"
import { ConversationMessage } from "../../../kit/Conversation.ts"

// The coding agent's nouns. A session is one task an agent works on in one repository: its
// conversation, its plan, the steps it ran, the files it changed, the tests and terminal output,
// the approval it's waiting for, and the pull request it opened.

/** A file in the session's working copy. `before` is the base branch's text; null for a new file. */
export const WorkspaceFile = Schema.Struct({ path: Schema.String, before: Schema.NullOr(Schema.String), after: Schema.String })
export type WorkspaceFile = typeof WorkspaceFile.Type

export const TestResult = Schema.Struct({ title: Schema.String, passed: Schema.Boolean, detail: Schema.String })
export type TestResult = typeof TestResult.Type

export const PlanItem = Schema.Struct({ id: Schema.String, label: Schema.String, status: Schema.Literals(["not-started", "in-progress", "done"]) })
export type PlanItem = typeof PlanItem.Type

/** One tool call or command the agent ran. */
export const SessionStep = Schema.Struct({
	id: Schema.String, title: Schema.String, status: RunStatus,
	input: Schema.optional(Schema.String), result: Schema.optional(Schema.String), duration: Schema.optional(Schema.String),
})
export type SessionStep = typeof SessionStep.Type

/** An action the agent won't take until a person answers. */
export const Gate = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	tool: Schema.String,
	command: Schema.String,
	reason: Schema.String,
	state: Schema.Literals(["pending", "approved", "denied"]),
	answeredAt: Schema.optional(Schema.String),
})
export type Gate = typeof Gate.Type

export const PullRequest = Schema.Struct({
	number: Schema.Number,
	title: Schema.String,
	state: Schema.Literals(["draft", "open", "merged", "closed"]),
	review: Schema.Literals(["none", "requested", "approved"]),
	checks: Schema.Array(PullRequestCheck),
})
export type PullRequest = typeof PullRequest.Type

/** A page the agent's dev server shows, for the browser pane. */
export const Preview = Schema.Struct({ url: Schema.String, title: Schema.String, image: Schema.String })
export type Preview = typeof Preview.Type

export const SessionState = Schema.Literals(["working", "waiting", "review", "fixing", "approving", "approved", "stopped"])
export type SessionState = typeof SessionState.Type

export const Session = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	repo: Schema.String,
	branch: Schema.String,
	base: Schema.String,
	revision: Schema.Number,
	state: SessionState,
	startedAt: Schema.String,
	messages: Schema.Array(ConversationMessage),
	plan: Schema.Array(PlanItem),
	steps: Schema.Array(SessionStep),
	gate: Schema.NullOr(Gate),
	files: Schema.Array(WorkspaceFile),
	/** the paths the agent changed, a subset of `files` */
	changed: Schema.Array(Schema.String),
	tests: Schema.Array(TestResult),
	terminal: Schema.Array(TerminalEntry),
	pullRequest: Schema.NullOr(PullRequest),
	preview: Schema.NullOr(Preview),
})
export type Session = typeof Session.Type

export class SessionNotFound extends Schema.TaggedError<SessionNotFound>()("SessionNotFound", { id: Schema.String }) {}

/** The runner refused a request: `reason` is the sentence to show. */
export class SessionRefused extends Schema.TaggedError<SessionRefused>()("SessionRefused", { reason: Schema.String }) {}

export const failing = (session: Session) => session.tests.filter((test) => !test.passed).length
export const busy = (session: Session) => session.state === "working" || session.state === "fixing" || session.state === "approving"

/** How a session's state reads in a badge. */
export const stateBadge = (session: Session) => {
	switch (session.state) {
		case "approved": return { label: "Approved", tone: "success" } as const
		case "waiting": return { label: "Needs approval", tone: "warning" } as const
		case "working": return { label: "Working", tone: "info" } as const
		case "fixing": return { label: "Fixing", tone: "info" } as const
		case "approving": return { label: "Recording approval", tone: "info" } as const
		case "stopped": return { label: "Stopped", tone: "neutral" } as const
		case "review": return failing(session) > 0 ? { label: "Needs a fix", tone: "danger" } as const : { label: "Ready for review", tone: "neutral" } as const
	}
}

/** The dot beside a session in the sidebar. */
export const stateDot = (session: Session) => {
	switch (stateBadge(session).tone) {
		case "success": return "#16a34a"
		case "warning": return "#d97706"
		case "info": return "#2563eb"
		case "danger": return "#dc2626"
		default: return "#a1a1aa"
	}
}

export const engineer: Actor = { id: "rune", name: "Rune", kind: "agent" }
export const owner: Actor = { id: "maya", name: "Maya Chen", kind: "person" }

/** The person using the app. With sign-in, this comes from the session. */
export const me = { id: owner.id, name: owner.name, meta: "fieldwork" } as const

/** Repositories the agent may work in. With a code host connected, this comes from it. */
export const repositories = ["fieldwork/notifications", "fieldwork/workspace", "fieldwork/billing"] as const
