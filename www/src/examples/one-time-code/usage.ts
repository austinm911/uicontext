import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { type Redacted, Schema } from "effect"
import { OneTimeCode } from "../../../../src/OneTimeCode.ts"

const Message = UiSchema.TaggedEnum({
	UpdatedCode: { code: Schema.Redacted(Schema.String) },
	EnteredCode: { code: Schema.Redacted(Schema.String) },
})

export const CodeField = (h: Html.H<typeof Message.Type>, code: Redacted.Redacted<string>) =>
	OneTimeCode(h, {
		label: "Verification code",
		value: code,
		onChange: (next) => Message.UpdatedCode({ code: next }),
		onComplete: (next) => Message.EnteredCode({ code: next }),
	})
