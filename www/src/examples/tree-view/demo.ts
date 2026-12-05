import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { type TreeNode, TreeView } from "../../../../src/TreeView.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 22rem)" },
	panel: { padding: space.xs, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	open: { margin: 0, fontSize: font.sm, color: color.muted, overflowWrap: "anywhere" },
})

// a repository's files, as a code review or an editor's sidebar shows them
const files: ReadonlyArray<TreeNode> = [
	{ id: "src", parent: null, label: "src" },
	{ id: "src/app", parent: "src", label: "app" },
	{ id: "src/app/routes.ts", parent: "src/app", label: "routes.ts", meta: "4 KB" },
	{ id: "src/app/session.ts", parent: "src/app", label: "session.ts", meta: "11 KB" },
	{ id: "src/billing", parent: "src", label: "billing" },
	{ id: "src/billing/invoice.ts", parent: "src/billing", label: "invoice.ts", meta: "7 KB" },
	{ id: "src/billing/proration.ts", parent: "src/billing", label: "proration.ts", meta: "3 KB" },
	{ id: "src/billing/tax-rates-by-jurisdiction.generated.ts", parent: "src/billing", label: "tax-rates-by-jurisdiction.generated.ts", meta: "1.2 MB" },
	{ id: "src/main.ts", parent: "src", label: "main.ts", meta: "1 KB" },
	{ id: "test", parent: null, label: "test" },
	{ id: "test/invoice.test.ts", parent: "test", label: "invoice.test.ts", meta: "5 KB" },
	{ id: "package.json", parent: null, label: "package.json", meta: "2 KB" },
	{ id: "README.md", parent: null, label: "README.md", meta: "6 KB" },
]

const Message = UiSchema.TaggedEnum({
	ChangedExpanded: { expanded: Schema.Array(Schema.String) },
	Selected: { id: Schema.String },
})

export const RepositoryFiles = Html.component({
	name: "RepositoryFiles",
	model: Schema.Struct({ expanded: Schema.Array(Schema.String), selected: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ expanded: ["src", "src/billing"], selected: "src/billing/invoice.ts" }),
	update: {
		ChangedExpanded: ($, { expanded }) => $.evolve({ expanded }),
		Selected: ($, { id }) => $.evolve({ selected: id }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.div.attrs(sx(styles.panel)).children(
				TreeView(h, {
					props: { label: "Files", nodes: files, expanded: model.expanded, selected: model.selected },
					onEmit: {
						RequestedExpanded: ({ expanded }) => Message.ChangedExpanded({ expanded }),
						RequestedSelect: ({ id }) => Message.Selected({ id }),
					},
				}),
			),
			h.p.attrs(sx(styles.open)).children(model.selected === null ? "No file open" : model.selected),
		),
})

export const example = { title: "Files in a repository" }
