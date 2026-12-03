import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type MapperData, type MapperField, StepPanel } from "../../../../src/kit/StepPanel.ts"
import type { StepPickerApp } from "../../../../src/kit/StepPicker.ts"

const Message = UiSchema.TaggedEnum({
	PickedStep: { step: Schema.String, app: Schema.String, event: Schema.String },
	SetStepField: { step: Schema.String, field: Schema.String, value: Schema.String },
	TestedStep: { step: Schema.String },
})

export const StepSetup = (
	h: Html.H<typeof Message.Type>,
	step: { readonly id: string; readonly app: string | null; readonly event: string | null },
	apps: ReadonlyArray<StepPickerApp>,
	fields: ReadonlyArray<MapperField>,
	data: ReadonlyArray<MapperData>,
) =>
	StepPanel(h, {
		key: step.id,
		props: {
			id: step.id,
			title: "2. Create contact",
			app: { value: step.app, options: [] },
			event: { value: step.event, options: [] },
			catalog: { apps, for: "action" },
			fields,
			data,
			test: { note: "Testing creates a real contact." },
			can: ["test", "change"],
		},
		onEmit: {
			RequestedAppEvent: ({ id, app, event }) => Message.PickedStep({ step: id, app, event }),
			RequestedField: ({ id, field, value }) => Message.SetStepField({ step: id, field, value }),
			RequestedTest: ({ id }) => Message.TestedStep({ step: id }),
			RequestedContinue: () => undefined,
			RequestedApp: () => undefined,
			RequestedEvent: () => undefined,
			RequestedAccount: () => undefined,
			RequestedConnect: () => undefined,
			RequestedOptions: () => undefined,
			RequestedSample: () => undefined,
			RequestedRename: () => undefined,
		},
	})
