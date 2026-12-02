import { Schema } from "effect"
import { ApprovalChoice, ApprovalField, ApprovalState } from "../../../kit/Approval.ts"
import { Persona, PersonaState } from "../../../kit/Persona.ts"

// The personal assistant's nouns. A workspace has assistants (Accounts, Purchasing, Email…), and
// each assistant owns tasks. A task is a thread: the problem in your words, the assistant's plan in
// one sentence and a checklist, the browser it works in and the files it collects, then an outcome
// and anything that needs your OK.

export const Workspace = Schema.Struct({ id: Schema.String, name: Schema.String })
export type Workspace = typeof Workspace.Type

export const Assistant = Schema.Struct({
	id: Schema.String,
	workspace: Schema.String,
	name: Schema.String,
	persona: Persona,
	starred: Schema.Boolean,
})
export type Assistant = typeof Assistant.Type

export const Task = Schema.Struct({
	id: Schema.String,
	assistant: Schema.String,
	title: Schema.String,
	/** ISO 8601: its last activity */
	at: Schema.String,
	unread: Schema.Boolean,
	/** a routine starts it on a schedule */
	routine: Schema.Boolean,
	flagged: Schema.Boolean,
	state: PersonaState,
})
export type Task = typeof Task.Type

/** One step of a plan, in plain verbs: "Look for the money". */
export const PlanItem = Schema.Struct({ id: Schema.String, label: Schema.String, status: Schema.Literals(["not-started", "in-progress", "done"]) })
export type PlanItem = typeof PlanItem.Type

/** A page the assistant's browser shows, drawn from data. */
export const Page = Schema.Union([
	Schema.TaggedStruct("Mail", {
		folder: Schema.String,
		messages: Schema.Array(Schema.Struct({ id: Schema.String, from: Schema.String, subject: Schema.String, preview: Schema.String, date: Schema.String })),
		open: Schema.Struct({
			subject: Schema.String, from: Schema.String, address: Schema.String, date: Schema.String,
			attachment: Schema.optional(Schema.String), body: Schema.Array(Schema.String),
			table: Schema.Array(Schema.Struct({ label: Schema.String, value: Schema.String })),
		}),
	}),
	Schema.TaggedStruct("Invoice", {
		number: Schema.String, customer: Schema.String, status: Schema.String, issued: Schema.String, due: Schema.String,
		/** overdue reads red, paid green */
		tone: Schema.Literals(["overdue", "paid"]),
		lines: Schema.Array(Schema.Struct({ label: Schema.String, amount: Schema.String })), total: Schema.String,
	}),
	Schema.TaggedStruct("Bank", {
		account: Schema.String,
		rows: Schema.Array(Schema.Struct({ id: Schema.String, date: Schema.String, text: Schema.String, amount: Schema.String, lit: Schema.optional(Schema.Boolean) })),
	}),
	Schema.TaggedStruct("Note", { title: Schema.String, lines: Schema.Array(Schema.String) }),
])
export type Page = typeof Page.Type

export const Tab = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	url: Schema.String,
	mark: Schema.Struct({ letter: Schema.String, tone: Schema.Literals(["gray", "red", "orange", "yellow", "green", "blue", "indigo", "purple"]) }),
	page: Page,
})
export type Tab = typeof Tab.Type

export const TaskFile = Schema.Struct({ id: Schema.String, name: Schema.String, size: Schema.Number, source: Schema.String })
export type TaskFile = typeof TaskFile.Type

export const Entry = Schema.Union([
	Schema.TaggedStruct("Person", { id: Schema.String, at: Schema.String, text: Schema.String }),
	/** the assistant's plan: the job in one sentence, then the checklist */
	Schema.TaggedStruct("Plan", { id: Schema.String, at: Schema.String, text: Schema.String, items: Schema.Array(PlanItem), working: Schema.optional(Schema.String) }),
	Schema.TaggedStruct("Reply", { id: Schema.String, at: Schema.String, text: Schema.String }),
	/** what came of it, at a glance */
	Schema.TaggedStruct("Outcome", { id: Schema.String, at: Schema.String, title: Schema.String, lines: Schema.Array(Schema.String) }),
	Schema.TaggedStruct("Ask", {
		id: Schema.String, at: Schema.String, title: Schema.String, tool: Schema.optional(Schema.String),
		fields: Schema.Array(ApprovalField), choices: Schema.Array(ApprovalChoice), state: ApprovalState,
	}),
])
export type Entry = typeof Entry.Type

/** Everything live about one task: the thread, the browser and the files. */
export const Thread = Schema.Struct({
	task: Schema.String,
	entries: Schema.Array(Entry),
	tabs: Schema.Array(Tab),
	active: Schema.NullOr(Schema.String),
	files: Schema.Array(TaskFile),
	running: Schema.Boolean,
})
export type Thread = typeof Thread.Type

/** The workspace at a glance: its assistants and their tasks, newest first. */
export const Overview = Schema.Struct({ workspaces: Schema.Array(Workspace), assistants: Schema.Array(Assistant), tasks: Schema.Array(Task) })
export type Overview = typeof Overview.Type

export class TaskNotFound extends Schema.TaggedError<TaskNotFound>()("TaskNotFound", { task: Schema.String }) {}
/** The backend refused a change: `reason` is the sentence to show. */
export class AssistantRefused extends Schema.TaggedError<AssistantRefused>()("AssistantRefused", { reason: Schema.String }) {}

export const me = { id: "ada", name: "Ada Okafor", kind: "person" } as const
export const timeZone = "America/New_York"
