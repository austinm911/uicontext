import type { Html } from "effect/ui/html"
import { Members } from "../../../../src/Members.ts"
import { people, roles } from "../_shared/workspace.ts"

// Mira is a member: she sees who's here and their roles, and nothing she can change.

export const AsAMember = <M>(h: Html.H<M>) =>
	Members(h, {
		props: { agentId: "members-read-only", people: people(6), roles, me: "mira" },
		onEmit: {
			RequestedRole: () => undefined,
			RequestedRemove: () => undefined,
			RequestedInvite: () => undefined,
			RequestedResend: () => undefined,
			RequestedRevoke: () => undefined,
		},
	})

export const example = {
	title: "As a member",
	description: "Without `editable`, `removable` or `invite`, roles read as badges and nothing can change.",
	order: 2,
	uses: "audit-log",
}
