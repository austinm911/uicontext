import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Gallery } from "../../../../src/kit/Gallery.ts"
import type { Item, Property } from "../../../../src/kit/Property.ts"

const Message = UiSchema.TaggedEnum({ RequestedOpenProject: { id: Schema.String } })

export const ProjectGallery = (h: Html.H<typeof Message.Type>, projects: ReadonlyArray<Item>, fields: ReadonlyArray<Property>) =>
	Gallery(h, {
		props: { label: "Projects", records: projects, fields, view: { cover: "cover" } },
		onEmit: {
			RequestedOpen: ({ item }) => Message.RequestedOpenProject({ id: item }),
			RequestedCreate: () => undefined,
			RequestedEdit: () => undefined,
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedView: () => undefined,
			Selected: () => undefined,
		},
	})
