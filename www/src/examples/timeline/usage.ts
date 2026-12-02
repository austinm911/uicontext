import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type Item, type Property, Value } from "../../../../src/kit/Property.ts"
import { Timeline } from "../../../../src/kit/Timeline.ts"

const Message = UiSchema.TaggedEnum({
	RequestedEditProject: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedRange: { from: Schema.String, to: Schema.String },
})

export const ProjectTimeline = (
	h: Html.H<typeof Message.Type>,
	projects: ReadonlyArray<Item>,
	fields: ReadonlyArray<Property>,
	range: { readonly from: string; readonly to: string },
) =>
	Timeline(h, {
		props: { label: "Projects", records: projects, fields, view: { start: "start", end: "target" }, ...range, controls: true },
		onEmit: {
			RequestedEdit: (edit) => Message.RequestedEditProject(edit),
			RequestedRange: (next) => Message.RequestedRange(next),
			RequestedScale: () => undefined,
			RequestedOpen: () => undefined,
			RequestedCreate: () => undefined,
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedView: () => undefined,
			Selected: () => undefined,
		},
	})
