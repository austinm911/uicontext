import { Query } from "@effect/ui"
import { Schema } from "effect"
import type { Actor } from "../../../domain/Actor.ts"
import { ApprovalChoice, ApprovalField, ApprovalState } from "../../../kit/Approval.ts"

// The personal assistant's nouns: the person, their assistant, the day's calendar, their tasks, and
// the changes the assistant proposes and waits on a decision for.

export const person: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
export const assistant: Actor = { id: "lumen", name: "Lumen", kind: "agent" }

/** The person's time zone: their "today", and the times on their calendar. */
export const timeZone = "America/Los_Angeles"

export const AgendaEvent = Schema.Struct({ id: Schema.String, time: Schema.String, title: Schema.String, detail: Schema.String })
export type AgendaEvent = typeof AgendaEvent.Type

export const Task = Schema.Struct({ id: Schema.String, title: Schema.String, due: Schema.String, done: Schema.Boolean })
export type Task = typeof Task.Type

/**
 * A change the assistant wants to make, shown exactly as it will run. `digest` names this exact
 * payload: an answer must name it back, so a decision never lands on a changed proposal.
 */
export const Proposal = Schema.Struct({
	id: Schema.String,
	digest: Schema.String,
	title: Schema.String,
	fields: Schema.Array(ApprovalField),
	choices: Schema.Array(ApprovalChoice),
	state: ApprovalState,
})
export type Proposal = typeof Proposal.Type

/** A question to the assistant: the ids its two messages will have, and when it was asked. */
export const Question = Schema.Struct({ id: Schema.String, replyId: Schema.String, text: Schema.String, at: Schema.String })
export type Question = typeof Question.Type

export const Answer = Schema.Struct({ id: Schema.String, digest: Schema.String, choice: Schema.String, at: Schema.String })
export type Answer = typeof Answer.Type

export class TaskNotFound extends Schema.TaggedError<TaskNotFound>()("TaskNotFound", { id: Schema.String }) {}

/** The backend refused a change: `reason` is the sentence to show. */
export class AssistantRefused extends Schema.TaggedError<AssistantRefused>()("AssistantRefused", { reason: Schema.String }) {}

/** The morning brief: the first message of the day, drawn as a summary card. */
export const briefId = "morning-brief"

export const ConversationTag = Query.Tag("personal-assistant/conversation")
export const TasksTag = Query.Tag("personal-assistant/tasks")
export const AgendaTag = Query.Tag("personal-assistant/agenda")
export const ProposalsTag = Query.Tag("personal-assistant/proposals")

/** "Monday, November 30" and "Good morning", for the person's own day. */
export const dayOf = (now: string) => {
	const date = new Date(now)
	const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(date))
	return {
		date: new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone }).format(date),
		greeting: hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
	}
}
