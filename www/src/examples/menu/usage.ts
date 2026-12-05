import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Menu } from "../../../../src/Menu.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	PickedAction: { value: Schema.String },
	ToggledPinned: { pinned: Schema.Boolean },
})

// `pinned` lives in your Model; the menu asks for the change and your update makes it
export const ProjectMenu = (h: Html.H<typeof Message.Type>, pinned: boolean) =>
	Menu(h, {
		props: {
			label: "Project actions",
			entries: [
				{ _tag: "Item", value: "rename", label: "Rename" },
				{ _tag: "Checkbox", value: "pinned", label: "Pinned", checked: pinned },
				{ _tag: "Separator" },
				{ _tag: "Item", value: "delete", label: "Delete", tone: "danger" },
			],
		},
		onEmit: only({
			RequestedPick: ({ value }) => Message.PickedAction({ value }),
			RequestedToggle: ({ checked }) => Message.ToggledPinned({ pinned: checked }),
		}),
	})
