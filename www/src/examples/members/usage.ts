import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type Member, Members } from "../../../../src/kit/Members.ts"

const Message = UiSchema.TaggedEnum({
	RequestedMemberRole: { person: Schema.String, role: Schema.String },
	RequestedRemoveMember: { person: Schema.String },
	RequestedInviteMember: { email: Schema.String, role: Schema.String },
})

export const TeamMembers = (h: Html.H<typeof Message.Type>, people: ReadonlyArray<Member> | null, outcome: Outcome | null) =>
	Members(h, {
		props: {
			people,
			roles: [
				{ value: "admin", label: "Admin" },
				{ value: "member", label: "Member" },
			],
			me: "ana",
			editable: people?.filter((p) => p.id !== "ana").map((p) => p.id) ?? [],
			removable: people?.filter((p) => p.id !== "ana").map((p) => p.id) ?? [],
			invite: { roles: ["member", "admin"] },
			outcome,
		},
		onEmit: {
			RequestedRole: ({ person, role }) => Message.RequestedMemberRole({ person, role }),
			RequestedRemove: ({ person }) => Message.RequestedRemoveMember({ person }),
			RequestedInvite: ({ email, role }) => Message.RequestedInviteMember({ email, role }),
			RequestedResend: () => undefined,
			RequestedRevoke: () => undefined,
		},
	})
