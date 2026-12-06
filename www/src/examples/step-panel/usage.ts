import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type MapperData, type MapperField, StepPanel } from "../../../../src/StepPanel.ts"
import type { StepPickerApp } from "../../../../src/StepPicker.ts"

const Message = UiSchema.TaggedEnum({
	PickedStep: { step: Schema.String, app: Schema.String, event: Schema.String },
	UpdatedStepField: { step: Schema.String, field: Schema.String, value: Schema.String },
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
			id: step.id, title: "2. Create contact",
			app: { value: step.app, options: [] }, event: { value: step.event, options: [] },
			catalog: { apps, for: "action" }, fields, data,
			test: { note: "Testing creates a real contact." }, can: ["test", "change"],
		},
		// the events this app answers; the rest it leaves alone
		onEmit: (e) =>
			e._tag === "RequestedAppEvent" ? Message.PickedStep({ step: e.id, app: e.app, event: e.event })
			: e._tag === "RequestedField" ? Message.UpdatedStepField({ step: e.id, field: e.field, value: e.value })
			: e._tag === "RequestedTest" ? Message.TestedStep({ step: e.id })
			: undefined,
	})
