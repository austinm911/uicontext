import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type CanvasStep, WorkflowCanvas } from "../../../../src/kit/Canvas.ts"

const Message = UiSchema.TaggedEnum({
	SelectedStep: { step: Schema.String },
	AddedStep: { path: Schema.String, index: Schema.Number },
	MovedStep: { path: Schema.String, from: Schema.Number, to: Schema.Number },
	RemovedStep: { step: Schema.String },
})

export const Steps = (h: Html.H<typeof Message.Type>, steps: ReadonlyArray<CanvasStep>, selected: string | null) =>
	WorkflowCanvas(h, {
		props: { id: "lead-intake", label: "New lead intake", steps, selected, can: ["add", "move", "remove"] },
		onEmit: {
			RequestedSelect: ({ step }) => Message.SelectedStep({ step }),
			RequestedAdd: ({ path, index }) => Message.AddedStep({ path, index }),
			RequestedMove: ({ path, from, to }) => Message.MovedStep({ path, from, to }),
			RequestedRemove: ({ step }) => Message.RemovedStep({ step }),
			RequestedSelectPath: () => undefined,
			RequestedAddPath: () => undefined,
			RequestedDuplicate: () => undefined,
			RequestedDisable: () => undefined,
			RequestedEdit: () => undefined,
		},
	})
