import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { StepPicker, type StepPickerApp } from "../../../../src/kit/StepPicker.ts"

const Message = UiSchema.TaggedEnum({
	PickedStep: { app: Schema.String, event: Schema.String },
	ClosedPicker: {},
})

export const AddStep = (h: Html.H<typeof Message.Type>, apps: ReadonlyArray<StepPickerApp>) =>
	StepPicker(h, {
		props: { apps, for: "action" },
		onEmit: {
			RequestedChange: ({ app, event }) => Message.PickedStep({ app, event }),
			RequestedClose: () => Message.ClosedPicker(),
		},
	})
