import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { DateField } from "../../../../src/DateField.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({ CommittedBirthday: { value: Schema.NullOr(Schema.String) } })

export const Birthday = (h: Html.H<typeof Message.Type>, birthday: string | null) =>
	DateField(h, {
		props: { label: "Birthday", value: birthday, max: "2026-12-02" },
		onEmit: only({ Committed: ({ value }) => Message.CommittedBirthday({ value }) }),
	})
