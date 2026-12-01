import { Schema } from "effect"
import type { ThreadMessage } from "../../kit/Thread.ts"

export const person = { id: "maya", name: "Maya Chen" }
export const assistant = { id: "lumen", name: "Lumen", agent: true }
export const AgendaEvent = Schema.Struct({ id: Schema.String, time: Schema.String, title: Schema.String, detail: Schema.String })
export const Task = Schema.Struct({ id: Schema.String, title: Schema.String, due: Schema.String, done: Schema.Boolean })
export type AgendaEvent = typeof AgendaEvent.Type
export type Task = typeof Task.Type

export const agenda: ReadonlyArray<AgendaEvent> = [
	{ id: "prep", time: "9:30 AM", title: "Workshop prep", detail: "30 min · Focus time" },
	{ id: "studio", time: "11:00 AM", title: "Studio sync", detail: "45 min · Studio team" },
	{ id: "review", time: "2:00 PM", title: "Design review", detail: "30 min · Fieldwork" },
]
export const tasks: ReadonlyArray<Task> = [
	{ id: "brief", title: "Review the workshop brief", due: "Today", done: false },
	{ id: "deposit", title: "Confirm the venue deposit", due: "Tomorrow", done: false },
	{ id: "notes", title: "File last week’s notes", due: "Today", done: true },
]

// Keep ids and digests bound to exactly the payload shown in the approval.
export const proposals = [
	{
		id: "agenda-email", digest: "agenda-email:v1", title: "Send the workshop agenda",
		fields: [{ label: "To", value: "studio-team@fieldwork.example" }, { label: "Subject", value: "Thursday’s workshop" },
			{ label: "Message", value: "Here’s the agenda for Thursday. Please bring one example to discuss.", kind: "long" }],
		choices: [{ id: "approve", label: "Approve draft", primary: true }, { id: "decline", label: "Decline" }],
	},
	{
		id: "prep-time", digest: "prep-time:v1", title: "Move workshop prep to 10:30 AM",
		fields: [{ label: "Calendar", value: "Personal" }, { label: "Change", value: "9:30 AM → 10:30 AM · 30 min" }],
		choices: [{ id: "approve", label: "Approve move", primary: true }, { id: "decline", label: "Decline" }],
	},
] as const

export const brief = {
	id: "morning-brief",
	title: "Morning brief",
	text: "**Your next meeting is Studio sync at 11:00 AM.** Review the workshop brief beforehand.\n\nThe workshop agenda is drafted. You have two decisions waiting, including a proposed move for your prep time.",
}
export const initialMessages: ReadonlyArray<ThreadMessage> = [
	{ id: "first", author: person, at: "8:02 AM", text: "Help me get ready for the workshop this week." },
	{ id: brief.id, author: assistant, at: "8:05 AM", text: brief.text },
]
