import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PermissionList, PermissionRequest } from "../../../../src/kit/PermissionSheet.ts"

const Message = UiSchema.TaggedEnum({
	ChangedAccess: { app: Schema.String, access: Schema.Literals(["always", "ask", "never"]) },
	Answered: { request: Schema.String, allow: Schema.Boolean },
})

// the settings list goes in a Sheet; the request goes in the conversation where the task stopped
export const Permissions = (h: Html.H<typeof Message.Type>) => [
	PermissionList(h, {
		apps: [{ id: "mail", name: "Mail", mark: { letter: "M", tone: "red" }, description: "Read, draft and send email", access: "ask" }],
		onChange: (app, access) => Message.ChangedAccess({ app, access }),
	}),
	PermissionRequest(h, {
		agent: "Work", state: "pending",
		apps: [{ id: "mail", name: "Mail", mark: { letter: "M", tone: "red" }, scope: "full", warning: "Can send email as you" }],
		onAllow: Message.Answered({ request: "p1", allow: true }),
		onDeny: Message.Answered({ request: "p1", allow: false }),
	}),
]
