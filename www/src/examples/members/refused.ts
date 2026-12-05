import type { Html } from "effect/ui/html"
import { refused } from "../../../../src/domain/Outcome.ts"
import { Members } from "../../../../src/kit/Members.ts"
import { people, roles } from "../_shared/workspace.ts"

// The server refused the last change, and says why.

export const Refused = <M>(h: Html.H<M>) =>
	Members(h, {
		props: {
			agentId: "members-refused",
			people: people(4),
			roles,
			me: "ana",
			editable: ["ben", "mira", "p3"],
			removable: ["ben", "mira", "p3"],
			outcome: refused("ben", "Ben is the last admin with billing access. Make someone else an admin first."),
		},
		onEmit: {
			RequestedRole: () => undefined,
			RequestedRemove: () => undefined,
			RequestedInvite: () => undefined,
			RequestedResend: () => undefined,
			RequestedRevoke: () => undefined,
		},
	})

export const example = {
	title: "A refused change",
	description: "A refusal shows under the row it is about, in the app's own words.",
	order: 3,
	uses: "audit",
}
