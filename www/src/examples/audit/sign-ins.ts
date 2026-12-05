import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { AuditLog, type AuditEntry } from "../../../../src/kit/Audit.ts"
import { ana, ben } from "../_shared/workspace.ts"

// Sign-ins with an action on each live one. Ending a session marks the entry ended.

const entries: ReadonlyArray<AuditEntry> = [
	{ id: "s1", at: "2026-12-01T09:12:00Z", actor: ana, action: "Signed in with", target: { label: "a passkey" }, place: "Lisbon, Portugal", detail: "Chrome on macOS", result: { status: "info", label: "Active" }, rowAction: "End session" },
	{ id: "s2", at: "2026-11-30T22:40:00Z", actor: ana, action: "Signed in with", target: { label: "a magic link" }, place: "Porto, Portugal", detail: "Safari on iPhone", result: { status: "info", label: "Active" }, rowAction: "End session" },
	{ id: "s3", at: "2026-11-30T18:03:00Z", actor: ben, action: "Tried to sign in with", target: { label: "a password" }, place: "Lagos, Nigeria", result: { status: "refused", reason: "Wrong password, 5 times. Locked for 15 minutes." } },
	{ id: "s4", at: "2026-11-29T08:55:00Z", actor: ben, action: "Signed in with", target: { label: "a password" }, place: "Lagos, Nigeria", detail: "Firefox on Windows", result: { status: "info", label: "Ended" } },
]

const Message = UiSchema.TaggedEnum({ EndedSession: { id: Schema.String } })

export const SignIns = Html.component({
	name: "AuditSignIns",
	model: Schema.Struct({ ended: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ ended: [] }),
	update: { EndedSession: ($, { id }) => $.evolve({ ended: (e) => [...e, id] }) },
	view: (h, { ended }) =>
		AuditLog(h, {
			props: {
				agentId: "audit-sign-ins",
				label: "Sign-ins",
				timeZone: "Europe/Lisbon",
				locale: "en-GB",
				entries: entries.map((e) => {
					if (!ended.includes(e.id)) return e
					const { rowAction: _, ...rest } = e
					return { ...rest, result: { status: "info" as const, label: "Ended by you" } }
				}),
			},
			onEmit: {
				RequestedRowAction: ({ id }) => Message.EndedSession({ id }),
				RequestedFilters: () => undefined,
				RequestedQuery: () => undefined,
				RequestedExport: () => undefined,
				RequestedMore: () => undefined,
			},
		}),
})

export const example = {
	title: "Sign-ins",
	description: "A row action on each live session. Ending one marks its entry ended.",
	order: 2,
	stage: "fill",
	uses: "members",
}
