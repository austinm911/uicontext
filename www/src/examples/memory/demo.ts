import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { MemoryEntry, MemoryViewer } from "../../../../src/kit/Memory.ts"

export const example = {
	title: "A personal assistant's memory",
	description:
		"Search what it remembers, correct an entry in place, forget one, approve what it proposed, or import notes from a Markdown file. Imports arrive as proposals.",
	order: 1,
}

const seed: ReadonlyArray<MemoryEntry> = [
	{ revision: "r1", id: "p1", text: "Book flights with an aisle seat, never a red-eye.", state: "proposed", author: "Learned from your trip to Lisbon", savedAt: "2026-11-30T18:20:00Z" },
	{ revision: "r1", id: "m1", text: "Grace's dentist is Dr. Osei at Harbour Dental, Tuesdays only.", state: "remembered", group: "People and places", source: { label: "Email from Harbour Dental" }, savedAt: "2026-11-12T09:02:00Z" },
	{ revision: "r1", id: "m2", text: "Mira is Grace's sister; her birthday is March 14.", state: "remembered", group: "People and places", source: { label: "Chat on Nov 3" }, savedAt: "2026-11-03T20:11:00Z" },
	{ revision: "r1", id: "m3", text: "Keep Friday afternoons free of meetings.", state: "remembered", group: "Calendar", source: { label: "Chat on Oct 28" }, savedAt: "2026-10-28T08:45:00Z" },
	{ revision: "r1", id: "m4", text: "Default meeting length is 25 minutes.", state: "remembered", group: "Calendar", savedAt: "2026-10-20T16:30:00Z" },
	{ revision: "r1", id: "m5", text: "Expense reports go to Ben Okafor in finance by the 3rd.", state: "remembered", group: "Work", source: { label: "Thread in #finance" }, savedAt: "2026-10-02T11:00:00Z" },
	{ revision: "r1", id: "m6", text: "Prefers summaries with the numbers first, as bullet points.", state: "remembered", group: "Work", savedAt: "2026-09-18T10:12:00Z" },
]

const Message = UiSchema.TaggedEnum({
	Corrected: { entry: Schema.String, text: Schema.String, request: Schema.optional(Schema.String), baseRevision: Schema.optional(Schema.String) },
	Forgot: { entry: Schema.String },
	Approved: { entry: Schema.String },
	Rejected: { entry: Schema.String },
	Switched: { on: Schema.Boolean },
	Reset: {},
	PickedNotes: { files: Schema.Array(Schema.instanceOf(File)) },
	Imported: { notes: Schema.Array(Schema.Struct({ file: Schema.String, text: Schema.String })) },
})

// Reads the picked files: each list item or line of text is one note.
const ReadNotes = Command.make("ReadNotes", { args: { files: Schema.Array(Schema.instanceOf(File)) } }, ({ files }) =>
	Effect.forEach(files, (file) =>
		Effect.promise(() => file.text()).pipe(
			Effect.map((text) =>
				text
					.split("\n")
					.map((line) => line.replace(/^\s*[-*]\s*/u, "").trim())
					.filter((line) => line !== "" && !line.startsWith("#"))
					.map((line) => ({ file: file.name, text: line })),
			),
		),
	).pipe(Effect.map((all) => Message.Imported({ notes: all.flat().slice(0, 50) }))),
)

export const AssistantMemory = Html.component({
	name: "AssistantMemory",
	model: Schema.Struct({ entries: Schema.Array(MemoryEntry), on: Schema.Boolean, outcome: Schema.NullOr(Outcome), imported: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ entries: seed, on: true, outcome: null, imported: 0 }),
	update: {
		// the app checks the revision the correction started from, so two edits can't overwrite each other
		Corrected: ($, { entry, text, request, baseRevision }) => {
			if (request === undefined) return $.model
			const current = $.model.entries.find((e) => e.id === entry)
			if (current === undefined || current.revision !== baseRevision) {
				return $.evolve({ outcome: { _tag: "Refused", request, reason: "This memory changed. Review the latest version." } })
			}
			return $.evolve({
				entries: (es) => es.map((e) => (e.id === entry ? { ...e, text, revision: request } : e)),
				outcome: { _tag: "Accepted", request },
			})
		},
		Forgot: ($, { entry }) => $.evolve({ entries: (es) => es.filter((e) => e.id !== entry) }),
		Approved: ($, { entry }) =>
			$.evolve({ entries: (es) => es.map((e) => (e.id === entry ? { ...e, state: "remembered" as const, group: "Travel" } : e)) }),
		Rejected: ($, { entry }) => $.evolve({ entries: (es) => es.filter((e) => e.id !== entry) }),
		Switched: ($, { on }) => $.evolve({ on }),
		Reset: ($) => $.evolve({ entries: [] }),
		PickedNotes: ($, { files }) => $.evolve({}).run(ReadNotes.make({ files })),
		Imported: ($, { notes }) =>
			$.evolve({
				imported: (n) => n + notes.length,
				entries: (es) => [
					...notes.map((note, i) => ({
						revision: "r1",
						id: `import-${$.model.imported + i}`,
						text: note.text,
						state: "proposed" as const,
						author: `Imported from ${note.file}`,
					})),
					...es,
				],
			}),
	},
	view: (h, model) =>
		MemoryViewer(h, {
			props: {
				id: "grace",
				agentId: "memory-assistant",
				label: "What your assistant remembers",
				entries: model.entries,
				memory: { state: model.on ? "on" : "off", note: model.on ? "It uses these in every chat." : "Memory is off. Notes are kept but not used." },
				can: ["correct", "forget", "approve", "reset", "import"],
				resetText: "Reset removes everything your assistant remembers about you.",
				outcome: model.outcome,
				empty: { title: "Nothing remembered yet", hint: "Tell your assistant something to remember, or import notes." },
				timeZone: "Europe/London",
			},
			onEmit: {
				RequestedCorrect: ({ entry, text, request, baseRevision }) => Message.Corrected({ entry, text, request, baseRevision }),
				RequestedForget: ({ entry }) => Message.Forgot({ entry }),
				RequestedApprove: ({ entry }) => Message.Approved({ entry }),
				RequestedReject: ({ entry }) => Message.Rejected({ entry }),
				RequestedMemory: ({ on }) => Message.Switched({ on }),
				RequestedReset: () => Message.Reset(),
				RequestedImport: ({ files }) => Message.PickedNotes({ files }),
			},
		}),
})
