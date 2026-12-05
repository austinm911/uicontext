import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { movePage, PageSection, PageTree, TreePage } from "../../../../src/kit/PageTree.ts"
import { sx } from "../../../../src/Sx.ts"

// Two thousand pages: 40 teams, each with meeting notes, specs and runbooks. Only open pages draw
// their subpages, so the tree stays quick however large the workspace grows.

const styles = stylex.create({ frame: { inlineSize: "min(18rem, 100%)", blockSize: 420, overflowY: "auto", overscrollBehavior: "contain" } })

const teams = ["Billing", "Search", "Mobile", "Payments", "Growth", "Design systems", "Data platform", "Support tools"]
const kinds = [
	{ title: "Meeting notes", icon: "🗒️", child: (n: number) => `Weekly sync, week ${n}` },
	{ title: "Specs", icon: "📐", child: (n: number) => `Spec ${n}: ${["Saved filters", "Bulk edit", "Audit export", "Offline mode", "Team invites"][n % 5]}` },
	{ title: "Runbooks", icon: "🧯", child: (n: number) => `Runbook ${n}: ${["Restart a worker", "Rotate keys", "Restore a backup", "Drain a queue"][n % 4]}` },
]

const pages: ReadonlyArray<TreePage> = Array.from({ length: 40 }, (_, t) => {
	const team = `team-${t}`
	const name = `${teams[t % teams.length]}${t >= teams.length ? ` ${Math.floor(t / teams.length) + 1}` : ""}`
	return [
		{ id: team, title: name, icon: "🏷️", section: "workspace" as const },
		...kinds.flatMap((kind, k) => {
			const folder = `${team}-${k}`
			return [
				{ id: folder, title: kind.title, icon: kind.icon, parent: team },
				...Array.from({ length: 16 }, (_, n) => ({ id: `${folder}-${n}`, title: kind.child(n + 1), parent: folder })),
			]
		}),
	]
}).flat()

const Message = UiSchema.TaggedEnum({
	OpenedPage: { page: Schema.String },
	MovedPage: { page: Schema.String, parent: Schema.NullOr(Schema.String), section: PageSection, before: Schema.NullOr(Schema.String) },
})

export const LargeWorkspace = Html.component({
	name: "LargeWorkspace",
	model: Schema.Struct({ pages: Schema.Array(TreePage), current: Schema.String }),
	message: Message,
}).make({
	init: () => ({ pages, current: "team-3-1-4" }),
	update: {
		OpenedPage: ($, { page }) => $.evolve({ current: page }),
		MovedPage: ($, move) => $.evolve({ pages: (p) => movePage(p, move) }),
	},
	view: (h, model) =>
		h.nav.attrs({ "aria-label": "Workspace pages", ...sx(styles.frame) }).children(
			PageTree(h, {
				props: { label: "Workspace pages", pages: model.pages, current: model.current, agentId: "page-tree:large" },
				onEmit: {
					RequestedOpen: ({ page }) => Message.OpenedPage({ page }),
					RequestedMove: (move) => Message.MovedPage(move),
					RequestedCreate: () => undefined,
					RequestedRename: () => undefined,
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
	title: "A large workspace",
	description: "Two thousand pages in forty teams. Only open pages draw their subpages, so the tree stays quick at any size.",
	order: 2,
}
