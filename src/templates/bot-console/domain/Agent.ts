import { Schema } from "effect"
import { ApprovalChoice, ApprovalField, ApprovalState } from "../../../kit/Approval.ts"
import { ComputerControl, ComputerState } from "../../../kit/Computer.ts"
import { MemoryEntry } from "../../../kit/Memory.ts"
import { Persona, PersonaState } from "../../../kit/Persona.ts"
import { RoutineResult } from "../../../kit/Routine.ts"
import { Skill } from "../../../kit/Skills.ts"

// The bot console's nouns. An agent is a contact with a job: a name, a face, and a status line that
// says what it did and what's next. Talking to one is a conversation of messages, quiet events
// ("Created routine"), files it made, and cards that wait on you (send this email, allow this
// sign-in). Each agent works on its own computer, which a person can take over, and runs routines
// on a schedule. Memory and skills are what it has learned.

export const Agent = Schema.Struct({
	id: Schema.String,
	name: Schema.String,
	persona: Persona,
	/** its latest status, as a result and what's next: "Inbox at 3. Two need replies." */
	status: Schema.String,
	/** ISO 8601: when it last spoke */
	at: Schema.String,
	unread: Schema.Boolean,
	/** what its face shows: working, waiting on you, done */
	state: PersonaState,
	/** what it's doing right now, while it works: "Reading Priya's reply" */
	activity: Schema.optional(Schema.String),
	/** on the phone's home, above the list */
	pinned: Schema.Boolean,
})
export type Agent = typeof Agent.Type

/** A file an agent made or fetched, as it appears in the conversation. */
export const AgentFile = Schema.Struct({ id: Schema.String, name: Schema.String, size: Schema.Number, detail: Schema.optional(Schema.String) })
export type AgentFile = typeof AgentFile.Type

export const Entry = Schema.Union([
	Schema.TaggedStruct("Person", { id: Schema.String, text: Schema.String, at: Schema.String, mentions: Schema.Array(Schema.String) }),
	Schema.TaggedStruct("Reply", {
		id: Schema.String,
		text: Schema.String,
		at: Schema.String,
		/** working: no words yet, `doing` says what it's on */
		status: Schema.Literals(["working", "done", "stopped"]),
		doing: Schema.optional(Schema.String),
		files: Schema.Array(AgentFile),
	}),
	/** something that happened: a routine made, another agent asked */
	Schema.TaggedStruct("Event", {
		id: Schema.String,
		at: Schema.String,
		icon: Schema.Literals(["routine", "handoff", "message", "memory"]),
		text: Schema.String,
		subject: Schema.optional(Schema.String),
		/** what the subject opens: a routine's id, another agent's id */
		routine: Schema.optional(Schema.String),
		agent: Schema.optional(Schema.String),
	}),
	/** an action with outside impact, waiting on the person */
	Schema.TaggedStruct("Action", {
		id: Schema.String,
		at: Schema.String,
		title: Schema.String,
		tool: Schema.optional(Schema.String),
		fields: Schema.Array(ApprovalField),
		choices: Schema.Array(ApprovalChoice),
		state: ApprovalState,
	}),
])
export type Entry = typeof Entry.Type

/** The agent's machine. */
export const Screen = Schema.Struct({
	state: ComputerState,
	control: ComputerControl,
	url: Schema.optional(Schema.String),
	/** why it asks for the person: "Enter the code from your phone; I'll wait." */
	note: Schema.optional(Schema.String),
	/** what the page shows, drawn into the screen image */
	page: Schema.Struct({ title: Schema.String, lines: Schema.Array(Schema.String), highlight: Schema.optional(Schema.Number) }),
})
export type Screen = typeof Screen.Type

/** Everything live about one agent: the conversation and the computer. */
export const Session = Schema.Struct({
	agent: Schema.String,
	entries: Schema.Array(Entry),
	screen: Screen,
	running: Schema.Boolean,
})
export type Session = typeof Session.Type

export const Routine = Schema.Struct({
	id: Schema.String,
	name: Schema.String,
	instruction: Schema.String,
	/** in plain words: "Every day at 8:00 AM" */
	schedules: Schema.Array(Schema.String),
	active: Schema.Boolean,
	/** newest first */
	runs: Schema.Array(RoutineResult),
})
export type Routine = typeof Routine.Type

export { MemoryEntry, Skill }

export class AgentNotFound extends Schema.TaggedError<AgentNotFound>()("AgentNotFound", { agent: Schema.String }) {}
/** The backend refused a change: `reason` is the sentence to show. */
export class AgentRefused extends Schema.TaggedError<AgentRefused>()("AgentRefused", { reason: Schema.String }) {}

/** The person using the console. With sign-in, this comes from the session. */
export const me = { id: "ada", name: "Ada Okafor", kind: "person" } as const

/** The person's time zone: their "today", and every time shown. */
export const timeZone = "America/New_York"

/** "Morning briefing · Every day at 8:00 AM", or "Paused". */
export const routineLine = (routine: Routine) => (routine.active ? routine.schedules[0] ?? "No schedule" : "Paused")

/**
 * Reads a schedule from a request in plain words, for a routine made from the chat: "every morning
 * at 8" is "Every day at 8:00 AM". Undefined when the text names no time.
 */
export const scheduleFrom = (text: string): string | undefined => {
	const lower = text.toLowerCase()
	const time = /\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/u.exec(lower)
	const morning = /\bmorning\b/u.test(lower)
	if (time === null && !morning) return undefined
	let hour = time === null ? 8 : Number(time[1])
	const minutes = time?.[2] ?? "00"
	const half = time?.[3] ?? (hour < 7 || /\b(evening|night)\b/u.test(lower) ? "pm" : "am")
	if (hour > 12) hour -= 12
	const at = `${hour === 0 ? 12 : hour}:${minutes} ${half.toUpperCase()}`
	const days = /\bweekday/u.test(lower) ? "Weekdays" : /\b(monday|mondays)\b/u.test(lower) ? "Every Monday" : /\b(friday|fridays)\b/u.test(lower) ? "Every Friday" : "Every day"
	return `${days} at ${at}`
}

/** "Inbox's", "Vendor Bills'": a name that owns something. */
export const possessive = (name: string) => (/s$/iu.test(name) ? `${name}'` : `${name}'s`)
