import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MemoryCorrectionOutcome, MemoryEntry, MemoryViewer } from "../../../src/kit/Memory.ts"
import { Section } from "../Section.ts"

// K-MEMORY: what the agent remembers in a channel, with one entry it proposed. The section plays
// the app and applies corrections, forgets, approvals and resets.

const Message = UiSchema.TaggedEnum({
	Corrected: {
		entry: Schema.String,
		text: Schema.String,
		request: Schema.optional(Schema.String),
		baseRevision: Schema.optional(Schema.String),
	},
	Forgot: { entry: Schema.String },
	Approved: { entry: Schema.String },
	Rejected: { entry: Schema.String },
	Switched: { on: Schema.Boolean },
	Reset: {},
})

const seed: ReadonlyArray<MemoryEntry> = [
	{
		revision: "initial",
		id: "m4",
		text: "Weekly reports go out on Monday mornings, not Friday.",
		state: "proposed",
		author: "Taught by Grace",
		source: { label: "Thread in #sales", href: "#thread" },
		savedAt: "2026-11-29T10:12:00Z",
	},
	{
		revision: "initial",
		id: "m1",
		text: "Deals over 50k need a second approver from finance.",
		state: "remembered",
		group: "Channel notes",
		source: { label: "#sales", href: "#sales" },
		savedAt: "2026-11-20T14:02:00Z",
	},
	{
		revision: "initial",
		id: "m2",
		text: "Ada prefers summaries as bullet points with the numbers first.",
		state: "remembered",
		group: "Channel notes",
		source: { label: "Chat with Ada", href: "#chat" },
		savedAt: "2026-11-24T09:30:00Z",
	},
	{
		revision: "initial",
		id: "m3",
		text: "The fiscal year starts in February.",
		state: "remembered",
		group: "Workspace notes",
		readOnly: "Workspace notes are read-only in this channel",
		savedAt: "2026-10-02T08:00:00Z",
	},
]

export const MemorySection = Html.component({
	name: "MemorySection",
	model: Schema.Struct({
		entries: Schema.Array(MemoryEntry),
		on: Schema.Boolean,
		correctionOutcome: Schema.NullOr(MemoryCorrectionOutcome),
	}),
	message: Message,
}).make({
	init: () => ({ entries: seed, on: true, correctionOutcome: null }),
	update: {
		Corrected: ($, { entry, text, request, baseRevision }) => {
			if (request === undefined) return $.model
			const current = $.model.entries.find((e) => e.id === entry)
			if (current === undefined || current.readOnly !== undefined || current.revision !== baseRevision) {
				return $.evolve({ correctionOutcome: { request, refused: "This memory changed. Review the latest version." } })
			}
			return $.evolve({
				entries: (entries) => entries.map((e) => (e.id === entry ? { ...e, text, revision: request } : e)),
				correctionOutcome: { request, refused: null },
			})
		},
		Forgot: ($, { entry }) => $.evolve({ entries: (es) => es.filter((e) => e.id !== entry) }),
		Approved: ($, { entry }) =>
			$.evolve({
				entries: (es) =>
					es.map((e) => (e.id === entry ? { ...e, state: "remembered" as const, group: "Channel notes" } : e)),
			}),
		Rejected: ($, { entry }) => $.evolve({ entries: (es) => es.filter((e) => e.id !== entry) }),
		Switched: ($, { on }) => $.evolve({ on }),
		Reset: ($) => $.evolve({ entries: (es) => es.filter((e) => e.readOnly !== undefined) }),
	},
	view: (h, model) =>
		Section(h, {
			title: "Memory viewer",
			kit: "K-MEMORY",
			note: "Each entry says where and when it was saved. Correct in place; forget after a confirmation that quotes it; approve what the agent proposed; reset asks twice. The switch is a native checkbox with role=switch.",
			children: [
				MemoryViewer(h, {
					props: {
						id: "sales",
						agentId: "gallery-memory",
						label: "What the agent remembers in #sales",
						entries: model.entries,
						memory: {
							state: model.on ? "on" : "off",
							note: model.on
								? "It uses these notes in this channel's threads."
								: "Memory is off. Notes are kept but not used.",
						},
						can: ["correct", "forget", "approve", "reset"],
						resetText: "Reset removes every channel note. Workspace notes stay.",
						resetScope: {
							count: model.entries.filter((e) => e.state === "remembered" && e.readOnly === undefined).length,
							description: "Channel notes and pending suggestions are removed for good. Workspace notes stay.",
						},
						correctionOutcome: model.correctionOutcome,
						empty: {
							title: "Nothing remembered yet",
							hint: "Ask the agent to remember something, or teach it in a thread.",
						},
						timeZone: "Europe/London",
					},
					onEmit: {
						RequestedCorrect: ({ entry, text, request, baseRevision }) =>
							Message.Corrected({ entry, text, request, baseRevision }),
						RequestedForget: ({ entry }) => Message.Forgot({ entry }),
						RequestedApprove: ({ entry }) => Message.Approved({ entry }),
						RequestedReject: ({ entry }) => Message.Rejected({ entry }),
						RequestedMemory: ({ on }) => Message.Switched({ on }),
						RequestedReset: () => Message.Reset(),
					},
				}),
			],
		}),
})

/** What agents may do in this section: collected into the docs' allow list (agent.config.ts). */
