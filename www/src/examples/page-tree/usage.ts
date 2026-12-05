import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { PageTree, type TreePage } from "../../../../src/PageTree.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	OpenedPage: { page: Schema.String },
	RenamedPage: { page: Schema.String, title: Schema.String },
})

export const Pages = (h: Html.H<typeof Message.Type>, pages: ReadonlyArray<TreePage>, current: string) =>
	PageTree(h, {
		props: { label: "Pages", pages, current },
		onEmit: only({
			RequestedOpen: ({ page }) => Message.OpenedPage({ page }),
			RequestedRename: ({ page, title }) => Message.RenamedPage({ page, title }),
		}),
	})
