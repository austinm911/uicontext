import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FormField, Input } from "../../../../src/FormControls.ts"

const Message = UiSchema.TaggedEnum({ ChangedEmail: { email: Schema.String } })

export const EmailField = (h: Html.H<typeof Message.Type>, email: string) =>
	FormField(h, { id: "invite-email", label: "Email", description: "We'll send the invitation here." }, (attrs) =>
		Input(h)
			.attrs({ ...attrs, type: "email", autocomplete: "email" })
			.value(email)
			.on("input", ({ value }) => Message.ChangedEmail({ email: value })))
