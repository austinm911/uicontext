import type { ThreadMessage } from "../../../kit/Thread.ts"
import { type AgendaEvent, assistant, briefId, person, type Proposal, type Task } from "../domain/Assistant.ts"

// The sample day the in-memory service starts from. Delete this file once your backend serves the
// person's real calendar, tasks and conversation.

export const seedAgenda: ReadonlyArray<AgendaEvent> = [
	{ id: "prep", time: "9:30 AM", title: "Workshop prep", detail: "30 min · Focus time" },
	{ id: "studio", time: "11:00 AM", title: "Studio sync", detail: "45 min · Studio team" },
	{ id: "review", time: "2:00 PM", title: "Design review", detail: "30 min · Fieldwork" },
]

export const seedTasks: ReadonlyArray<Task> = [
	{ id: "brief", title: "Review the workshop brief", due: "Today", done: false },
	{ id: "deposit", title: "Confirm the venue deposit", due: "Tomorrow", done: false },
	{ id: "notes", title: "File last week’s notes", due: "Today", done: true },
]

export const seedProposals: ReadonlyArray<Proposal> = [
	{
		id: "agenda-email", digest: "agenda-email:v1", title: "Send the workshop agenda",
		fields: [{ label: "To", value: "studio-team@fieldwork.example" }, { label: "Subject", value: "Thursday’s workshop" },
			{ label: "Message", value: "Here’s the agenda for Thursday. Please bring one example to discuss.", kind: "long" }],
		choices: [{ id: "approve", label: "Approve draft", primary: true }, { id: "decline", label: "Decline" }],
		state: { _tag: "Pending" },
	},
	{
		id: "prep-time", digest: "prep-time:v1", title: "Move workshop prep to 10:30 AM",
		fields: [{ label: "Calendar", value: "Personal" }, { label: "Change", value: "9:30 AM → 10:30 AM · 30 min" }],
		choices: [{ id: "approve", label: "Approve move", primary: true }, { id: "decline", label: "Decline" }],
		state: { _tag: "Pending" },
	},
]

export const briefText = "**Your next meeting is Studio sync at 11:00 AM.** Review the workshop brief beforehand.\n\nThe workshop agenda is drafted. You have two decisions waiting, including a proposed move for your prep time."

export const seedConversation: ReadonlyArray<ThreadMessage> = [
	{ id: "m0", actor: person, at: "2026-11-30T13:30:00.000Z", body: "Help me get ready for the workshop this week." },
	{ id: briefId, actor: assistant, at: "2026-11-30T13:31:00.000Z", body: briefText },
]

/** What the sample assistant says, from what was asked and the person's day. */
export const replyTo = (text: string, agenda: ReadonlyArray<AgendaEvent>, tasks: ReadonlyArray<Task>) => {
	const meetings = agenda.map(({ time, title }) => `- ${time} · ${title}`).join("\n")
	const todo = tasks.filter(({ done }) => !done).map(({ title }) => `- ${title}`).join("\n")
	if (/calendar|schedule|meeting|when|day/iu.test(text)) return `Here’s your schedule today.\n\n${meetings}`
	return todo === "" ? "You’ve checked off all your tasks." : `Here’s what’s still on your list.\n\n${todo}`
}
