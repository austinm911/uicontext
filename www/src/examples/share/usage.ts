import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { Share, type ShareCandidate, type ShareEntry } from "../../../../src/kit/Share.ts"

const Message = UiSchema.TaggedEnum({
	RequestedShareAdd: { id: Schema.String, role: Schema.String },
	RequestedShareInvite: { request: Schema.String, emails: Schema.Array(Schema.String), role: Schema.String },
	RequestedShareRole: { id: Schema.String, role: Schema.String },
	RequestedShareRemove: { id: Schema.String },
})

// every change is a request; the app answers through `outcomes` and sends the new entries back
export const PageSharing = (
	h: Html.H<typeof Message.Type>,
	page: { readonly title: string; readonly entries: ReadonlyArray<ShareEntry>; readonly members: ReadonlyArray<ShareCandidate>; readonly outcomes: ReadonlyArray<Outcome> },
) =>
	Share(h, {
		props: {
			objectName: page.title,
			roles: [
				{ value: "view", label: "Can view" },
				{ value: "edit", label: "Can edit" },
			],
			entries: page.entries,
			candidates: page.members,
			inviteEmails: true,
			can: ["manage"],
			outcomes: page.outcomes,
		},
		onEmit: {
			RequestedAdd: ({ id, role }) => Message.RequestedShareAdd({ id, role }),
			RequestedInvite: ({ request, emails, role }) => Message.RequestedShareInvite({ request, emails, role }),
			RequestedRole: ({ id, role }) => Message.RequestedShareRole({ id, role }),
			RequestedRemove: ({ id }) => Message.RequestedShareRemove({ id }),
			RequestedGeneral: () => undefined,
			RequestedInviteLink: () => undefined,
			RequestedClose: () => undefined,
		},
	})
