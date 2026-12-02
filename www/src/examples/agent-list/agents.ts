import type { Persona, PersonaState } from "../../../../src/kit/Persona.ts"

// Agents as a console lists them: each with a face, its latest status and when it spoke.
export interface SampleAgent {
	readonly id: string
	readonly name: string
	readonly persona: Persona
	readonly state: PersonaState
	readonly stamp: string
	readonly status: string
	readonly unread: boolean
	readonly activity?: string
}

export const agents: ReadonlyArray<SampleAgent> = [
	{ id: "chief", name: "Chief of Staff", persona: { shape: "circle", color: "purple" }, state: "done", stamp: "8:41 AM", status: "Morning check-in done. All on track, no blockers.", unread: false },
	{ id: "inbox", name: "Inbox", persona: { shape: "drop", color: "blue" }, state: "waiting", stamp: "8:30 AM", status: "Inbox at 3. Two need replies.", unread: true },
	{ id: "recruiting", name: "Recruiting", persona: { shape: "circle", color: "brown" }, state: "working", stamp: "8:22 AM", status: "Shortlist of 5 ready for your review.", unread: true, activity: "Comparing portfolios" },
	{ id: "calendar", name: "Calendar", persona: { shape: "cloud", color: "green" }, state: "done", stamp: "7:55 AM", status: "Moved Thursday's 1:1. Conflict cleared.", unread: false },
	{ id: "support", name: "Support", persona: { shape: "pill", color: "red" }, state: "done", stamp: "Yesterday", status: "9 resolved, 1 escalated.", unread: false },
	{ id: "receipts", name: "Receipts", persona: { shape: "triangle", color: "pink" }, state: "blocked", stamp: "Tuesday", status: "13 coded, one missing a total.", unread: false },
]
