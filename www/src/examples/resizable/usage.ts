import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Resizable } from "../../../../src/Resizable.ts"

export const DocWithPreview = <M>(h: Html.H<M>, editor: View.Content<M>, preview: View.Content<M>) =>
	Resizable(h, {
		label: "Editor and preview",
		storageKey: "doc-preview",
		panels: [
			{ id: "editor", label: "Editor", defaultSize: 50, min: 30, content: editor },
			{ id: "preview", label: "Preview", defaultSize: 50, min: 20, collapsible: true, content: preview },
		],
	})
