import { Query } from "@effect/ui"
import { Schema } from "effect"
import { RunStatus } from "../../../domain/Run.ts"
import { ComputerControl, ComputerState } from "../../../kit/Computer.ts"
import { MemoryEntry } from "../../../kit/Memory.ts"
import { RoutineResult, RoutineState, RoutineTrigger } from "../../../kit/Routine.ts"
import { Skill } from "../../../kit/Skills.ts"

// The bot console's nouns: bots, the conversation with each one (its replies, with the steps and tool
// calls behind them), the computer each bot works on, and what a bot knows and does on its own:
// skills, routines and memory. Bot status and run status use the domain's words.

export const Bot = Schema.Struct({
	id: Schema.String,
	name: Schema.String,
	/** what it's for, in a sentence */
	role: Schema.String,
	model: Schema.String,
	instructions: Schema.String,
	/** the bot people land on, and the one the workspace's shortcuts talk to; exactly one is */
	primary: Schema.Boolean,
	/** a color for its mark in the sidebar */
	tint: Schema.String,
})
export type Bot = typeof Bot.Type

/** One tool call or action inside a reply, as Steps shows it. */
export const ReplyStep = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	status: RunStatus,
	input: Schema.optionalKey(Schema.String),
	result: Schema.optionalKey(Schema.String),
	duration: Schema.optionalKey(Schema.String),
})
export type ReplyStep = typeof ReplyStep.Type

export const ChatEntry = Schema.Union([
	Schema.TaggedStruct("Person", { id: Schema.String, text: Schema.String, at: Schema.String }),
	Schema.TaggedStruct("Reply", {
		id: Schema.String,
		text: Schema.String,
		at: Schema.String,
		status: Schema.Literals(["waiting", "streaming", "succeeded", "stopped", "failed"]),
		steps: Schema.Array(ReplyStep),
		/** how long it thought before it acted */
		thought: Schema.optional(Schema.Number),
	}),
])
export type ChatEntry = typeof ChatEntry.Type

/** The bot's machine, as the computer pane shows it. */
export const Screen = Schema.Struct({
	state: ComputerState,
	control: ComputerControl,
	url: Schema.optional(Schema.String),
	activity: Schema.optional(Schema.String),
	/** what the page shows: its title and a few lines, drawn into the screen image */
	page: Schema.Struct({ title: Schema.String, lines: Schema.Array(Schema.String), highlight: Schema.optional(Schema.Number) }),
})
export type Screen = typeof Screen.Type

/** Everything live about one bot's session: the conversation and the computer. */
export const Session = Schema.Struct({
	bot: Schema.String,
	entries: Schema.Array(ChatEntry),
	screen: Screen,
	running: Schema.Boolean,
})
export type Session = typeof Session.Type

export const Routine = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	trigger: RoutineTrigger,
	state: RoutineState,
	nextRun: Schema.NullOr(Schema.String),
	lastResults: Schema.Array(RoutineResult),
})
export type Routine = typeof Routine.Type

/** What a bot may do on its own; each is a switch on the settings page. */
export const permissionKeys = ["browse", "code", "email", "purchases"] as const
export const Permissions = Schema.Struct({
	browse: Schema.Boolean,
	code: Schema.Boolean,
	email: Schema.Boolean,
	purchases: Schema.Boolean,
})
export type Permissions = typeof Permissions.Type

export const BotProfile = Schema.Struct({ name: Schema.String, role: Schema.String, model: Schema.String, instructions: Schema.String })
export type BotProfile = typeof BotProfile.Type

export { MemoryEntry, Skill }

export class BotNotFound extends Schema.TaggedError<BotNotFound>()("BotNotFound", { bot: Schema.String }) {}
/** The backend refused a change: `reason` is the sentence to show. */
export class BotRefused extends Schema.TaggedError<BotRefused>()("BotRefused", { reason: Schema.String }) {}

export const BotsTag = Query.Tag("bot-console/bots")
export const SkillsTag = Query.Tag("bot-console/skills")
export const RoutinesTag = Query.Tag("bot-console/routines")
export const MemoryTag = Query.Tag("bot-console/memory")

export const models = [
	{ value: "fast", label: "Fast — quick answers, lower cost" },
	{ value: "balanced", label: "Balanced — the default" },
	{ value: "deep", label: "Deep — long tasks, careful reasoning" },
] as const

/** The person using the console. With sign-in, this comes from the session. */
export const me = { id: "ada", name: "Ada Okafor", meta: "Operations" } as const

/** Where a page starts its clock: when the sample data was written. */
export const timeZone = "America/New_York"

// ---------------------------------------------------------------------------
// Memory import: turn an export (notes, a list, another assistant's memory file) into entries
// ---------------------------------------------------------------------------

/** One memory found in pasted text, and whether the bot already knows it. */
export const ImportCandidate = Schema.Struct({ id: Schema.String, text: Schema.String, duplicate: Schema.Boolean })
export type ImportCandidate = typeof ImportCandidate.Type

const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/gu, " ").trim()

/**
 * Splits pasted text into memories: one per line or bullet, without list markers, headings, blank
 * lines or repeats. Each is marked a duplicate when the bot already remembers the same words.
 */
export const parseMemories = (text: string, known: ReadonlyArray<{ readonly text: string }>): ReadonlyArray<ImportCandidate> => {
	const seen = new Set(known.map((entry) => normalize(entry.text)))
	const found: Array<ImportCandidate> = []
	const taken = new Set<string>()
	for (const raw of text.split(/\r?\n/u)) {
		const line = raw.replace(/^\s*(?:[-*•]|\d+[.)]|\[[ x]\])\s*/u, "").replace(/^"|"$/gu, "").trim()
		if (line.length < 4 || /^#/u.test(line) || /:$/u.test(line)) continue
		const key = normalize(line)
		if (key === "" || taken.has(key)) continue
		taken.add(key)
		found.push({ id: `import-${found.length + 1}`, text: line, duplicate: seen.has(key) })
	}
	return found
}

/** A sample export, for trying the import without a file. */
export const sampleExport = `# Memory export
- Prefers summaries as three bullets, newest first
- Works from New York; meetings only between 10am and 4pm
- Quarterly reports go to finance@northwind.example
- The Q3 board deck lives in the Strategy folder
- Never books flights with overnight layovers
- Cite primary sources over news coverage.
- Prefers summaries as three bullets, newest first`
