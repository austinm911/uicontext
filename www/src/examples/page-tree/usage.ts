import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { PageTree, type TreePage } from "../../../../src/kit/PageTree.ts"

const Message = UiSchema.TaggedEnum({
	OpenedPage: { page: Schema.String },
	RenamedPage: { page: Schema.String, title: Schema.String },
})

export const Pages = (h: Html.H<typeof Message.Type>, pages: ReadonlyArray<TreePage>, current: string) =>
	PageTree(h, {
		props: { label: "Pages", pages, current },
		onEmit: {
			RequestedOpen: ({ page }) => Message.OpenedPage({ page }),
			RequestedRename: ({ page, title }) => Message.RenamedPage({ page, title }),
			RequestedCreate: () => undefined,
			RequestedMove: () => undefined,
			RequestedFavorite: () => undefined,
			RequestedDuplicate: () => undefined,
			RequestedDelete: () => undefined,
			RequestedCopyLink: () => undefined,
			RequestedExpand: () => undefined,
		},
	})
