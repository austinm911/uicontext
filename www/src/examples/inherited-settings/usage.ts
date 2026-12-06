import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ScopeSetting } from "../../../../src/Scope.ts"

const Message = UiSchema.TaggedEnum({ PickedRetention: { value: Schema.NullOr(Schema.String) } })

export const Retention = (h: Html.H<typeof Message.Type>, teamValue: string | null) =>
	ScopeSetting(h, {
		props: {
			label: "Keep run history for",
			options: [{ value: "30", label: "30 days" }, { value: "90", label: "90 days" }],
			levels: [
				{ id: "org", label: "Northwind", value: "30" },
				{ id: "ops", label: "Operations team", ...(teamValue === null ? {} : { value: teamValue }) },
			],
			can: ["edit"],
		},
		onEmit: {
			RequestedInherit: () => Message.PickedRetention({ value: null }),
			RequestedChange: ({ value }) => Message.PickedRetention({ value }),
		},
	})
