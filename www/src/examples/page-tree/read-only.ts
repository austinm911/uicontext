import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { PageTree, type TreePage } from "../../../../src/kit/PageTree.ts"
import { sx } from "../../../../src/Sx.ts"

// A guest's view of a shared handbook: pages open and expand, but `can: []` hides create, rename,
// move and delete, so there's nothing to drag and no row menu to change things.

const styles = stylex.create({ frame: { inlineSize: "min(18rem, 100%)" } })

const pages: ReadonlyArray<TreePage> = [
	{ id: "handbook", title: "Team handbook", icon: "📗", section: "workspace" },
	{ id: "onboarding", title: "Onboarding", icon: "👋", parent: "handbook" },
	{ id: "first-week", title: "Your first week", icon: "🗓️", parent: "onboarding" },
	{ id: "tools", title: "Accounts and tools", icon: "🔑", parent: "onboarding" },
	{ id: "time-off", title: "Time off", icon: "🌴", parent: "handbook" },
	{ id: "expenses", title: "Expenses", icon: "🧾", parent: "handbook" },
]

const Message = UiSchema.TaggedEnum({ OpenedPage: { page: Schema.String } })

export const SharedHandbook = Html.component({
	name: "SharedHandbook",
	model: Schema.Struct({ current: Schema.String }),
	message: Message,
}).make({
	init: () => ({ current: "first-week" }),
	update: { OpenedPage: ($, { page }) => $.evolve({ current: page }) },
	view: (h, { current }) =>
		h.nav.attrs({ "aria-label": "Handbook", ...sx(styles.frame) }).children(
			PageTree(h, {
				props: { label: "Handbook pages", pages, current, can: [] },
				onEmit: {
					RequestedOpen: ({ page }) => Message.OpenedPage({ page }),
					RequestedCreate: () => undefined,
					RequestedRename: () => undefined,
					RequestedMove: () => undefined,
					RequestedFavorite: () => undefined,
					RequestedDuplicate: () => undefined,
					RequestedDelete: () => undefined,
					RequestedCopyLink: () => undefined,
					RequestedExpand: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Read-only",
	description: "For a guest: pages open and expand, and `can: []` takes away creating, renaming, moving and deleting.",
	order: 1,
}
