import type { Actor } from "../../../../src/domain/Actor.ts"
import type { ActivityEntry, ActivityValue } from "../../../../src/kit/Activity.ts"
import { color } from "../../../../src/tokens.stylex.ts"
import { ada, ben, mira, scout } from "../_shared/team.ts"

// PAY-412's history over three days: people, an agent acting for Ada, a nightly routine, and
// versions of the description that can be restored.

export const triage: Actor = { id: "triage", name: "Nightly triage", kind: "routine" }

const ring = (label: string, progress: number, tone: string, dashed = false): ActivityValue => ({
	label,
	glyph: { _tag: "Ring", color: tone, progress, label, ...(dashed ? { dashed } : {}) },
})
export const backlog = ring("Backlog", 0, color.faint, true)
export const todo = ring("Todo", 0, color.muted)
export const doing = ring("In Progress", 0.5, color.caution)
export const review = ring("In Review", 0.75, color.info)

export const history: ReadonlyArray<ActivityEntry> = [
	{ id: "h1", actor: ben, action: "created the issue", at: "2026-11-29T16:52:00Z" },
	{ id: "h2", actor: ben, action: "set the priority to", to: { label: "Urgent" }, at: "2026-11-29T16:53:00Z" },
	{ id: "h3", actor: ben, action: "added the label", to: { label: "Checkout" }, at: "2026-11-29T16:54:00Z" },
	{ id: "h4", actor: triage, action: "changed the status", from: backlog, to: todo, at: "2026-11-30T02:00:00Z" },
	{
		id: "h5",
		actor: scout,
		onBehalfOf: ada,
		via: "team chat",
		action: "linked",
		to: { label: "PAY-398" },
		detail: "Same stack trace: the retry reuses the first attempt's idempotency key.",
		at: "2026-12-01T09:43:00Z",
		href: "#run-218",
	},
	{ id: "h6", actor: mira, action: "assigned the issue to", to: { label: "Mira Patel" }, at: "2026-12-01T09:46:00Z" },
	{ id: "h7", actor: mira, action: "changed the status", from: todo, to: doing, at: "2026-12-01T09:47:00Z" },
	{ id: "h8", actor: mira, action: "edited the description", restore: "Restore this version", at: "2026-12-01T10:20:00Z" },
	{ id: "h9", actor: ada, action: "changed the status", from: doing, to: review, at: "2026-12-01T11:32:00Z" },
]
