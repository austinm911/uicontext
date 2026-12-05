import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { TreeView } from "../../../../src/TreeView.ts"

const Message = UiSchema.TaggedEnum({
	ChangedExpanded: { expanded: Schema.Array(Schema.String) },
	Selected: { id: Schema.String },
})

const nodes = [
	{ id: "docs", parent: null, label: "docs" },
	{ id: "docs/setup.md", parent: "docs", label: "setup.md" },
	{ id: "README.md", parent: null, label: "README.md" },
]

export const Files = (h: Html.H<typeof Message.Type>, expanded: ReadonlyArray<string>, selected: string | null) =>
	TreeView(h, {
		props: { label: "Files", nodes, expanded, selected },
		onEmit: {
			RequestedExpanded: ({ expanded }) => Message.ChangedExpanded({ expanded }),
			RequestedSelect: ({ id }) => Message.Selected({ id }),
		},
	})
