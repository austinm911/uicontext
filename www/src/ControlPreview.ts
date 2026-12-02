import type { View } from "@effect/ui"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, buttonStyle } from "../../src/Button.ts"
import { Callout } from "../../src/Callout.ts"
import { CopyButton } from "../../src/CopyButton.ts"
import { DataTable } from "../../src/DataTable.ts"
import { FormField, Input, Select, Textarea } from "../../src/FormControls.ts"
import { GlyphView } from "../../src/Glyph.ts"
import { Crumbs, EmptyState, Page } from "../../src/Layout.ts"
import { PageHeader } from "../../src/PageHeader.ts"
import { Picker } from "../../src/Picker.ts"
import { Popover, PopoverTrigger } from "../../src/Popover.ts"
import { PageHeader as CompactPageHeader } from "../../src/compact-dashboard/page-header.ts"
import { NoticeView, StatusBadge } from "../../src/kit/Status.ts"
import { sx } from "../../src/Sx.ts"
import { choice, color, priority, status } from "../../src/tokens.stylex.ts"

const Message = UiSchema.TaggedEnum({
	PopoverChanged: { open: Schema.Boolean },
	PickedStatus: { value: Schema.String },
})
const statuses = [
	{ value: "todo", label: "To do", glyph: { _tag: "Ring" as const, color: color.muted, progress: 0, label: "To do" } },
	{
		value: "doing",
		label: "In progress",
		glyph: { _tag: "Ring" as const, color: color.caution, progress: 0.5, label: "In progress" },
	},
	{
		value: "done",
		label: "Done",
		glyph: { _tag: "Ring" as const, color: color.done, progress: 1, mark: "check" as const, label: "Done" },
	},
] as const
/** A StyleX variable group's tokens by name, without its internal keys. */
const tokensOf = (group: object): Readonly<Record<string, string>> =>
	Object.fromEntries(Object.entries(group).filter((entry): entry is [string, string] => typeof entry[1] === "string" && !entry[0].startsWith("__")))

const projects = [
	{ id: "site", name: "Website", owner: "Maya", status: "In progress" },
	{ id: "docs", name: "Docs", owner: "Eli", status: "Complete" },
	{ id: "api", name: "API", owner: "Sam", status: "Planned" },
]

export const ControlPreview = Html.component({
	name: "ControlPreview",
	props: Schema.Struct({ slug: Schema.String }),
	model: Schema.Struct({ popover: Schema.Boolean, status: Schema.String }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ popover: false, status: "doing" }),
	update: {
		PopoverChanged: ($, { open }) => $.evolve({ popover: open }),
		PickedStatus: ($, { value }) => $.evolve({ status: value }),
	},
	view: (h, model): View.Content<typeof Message.Type> => {
		const row = (children: View.Children<typeof Message.Type, never>) =>
			h.div.attr("class", "preview-row").children(children)
		switch (h.props.slug) {
			case "layout":
				return h.div.attr("class", "preview-wide preview-layout").children(
					Page(h, {
						header: Crumbs(h, ["Workspace", "Projects"]),
						body: [EmptyState(h, { title: "No projects yet", hint: "New projects will appear here." })],
					}),
				)
			case "status":
				return h.div
					.attr("class", "preview-stack")
					.children(
						row([
							StatusBadge(h, { tone: "neutral", label: "Pending" }),
							StatusBadge(h, { tone: "info", label: "Running" }),
							StatusBadge(h, { tone: "success", label: "Completed" }),
						]),
						NoticeView(h, { tone: "warning", text: "This workflow is paused." }),
					)
			case "data-table":
				return h.div.attr("class", "preview-wide").children(
					DataTable(h, {
						caption: "Projects",
						rows: projects,
						rowKey: ({ id }) => id,
						empty: "No projects.",
						columns: [
							{ key: "name", heading: "Name", rowHeader: true, cell: ({ name }) => name },
							{ key: "owner", heading: "Owner", cell: ({ owner }) => owner },
							{ key: "status", heading: "Status", cell: ({ status }) => status },
						],
					}),
				)
			case "page-header":
				return h.div.attr("class", "preview-wide").children(
					PageHeader(h, {
						title: "Projects",
						headingLevel: 2,
						description: "Plan and share work across your team.",
						actions: Button(h, { tone: "primary" }).children("New project"),
					}),
				)
			case "compact-page-header":
				return h.div.attr("class", "preview-wide").children(
					CompactPageHeader(h, {
						title: "Environments",
						description: "Manage where your workflows run.",
						actions: [Button(h, { tone: "primary" }).children("New environment")],
					}),
				)
			case "form-controls":
				return h.div.attr("class", "preview-stack").children(
					FormField(h, { id: "preview-name", label: "Name" }, (attrs) =>
						Input(h).attrs({ ...attrs, placeholder: "Website refresh" }),
					),
					FormField(h, { id: "preview-visibility", label: "Visibility" }, (attrs) =>
						Select(h).attrs(attrs).children(h.option.children("Team"), h.option.children("Private")),
					),
					FormField(h, { id: "preview-description", label: "Description" }, (attrs) =>
						Textarea(h).attrs({ ...attrs, rows: "2", placeholder: "Add a short description" }),
					),
				)
			case "popover":
				return row([
					PopoverTrigger(h, { target: "preview-share", style: buttonStyle({})[0] })
						.attrs(sx(...buttonStyle({})))
						.children("Share…"),
					Popover(h, {
						id: "preview-share",
						open: model.popover,
						label: "Share",
						onToggle: (open) => Message.PopoverChanged({ open }),
						children: [h.div.attr("class", "popover-sample").children("Anyone in the workspace can view this report.")],
					}),
				])
			case "picker":
				return row([
					Picker(h, {
						props: {
							agentId: "gallery-status",
							name: "Status",
							options: statuses,
							selected: model.status,
							empty: statuses[0],
							compact: false,
						},
						onEmit: { Picked: ({ value }) => Message.PickedStatus({ value }) },
					}),
				])
			case "copy-button":
				return row([
					h.code.children("workflow.run"),
					CopyButton(h, { props: { value: "workflow.run", label: "Copy" } }),
				])
			case "callout":
				return h.div
					.attr("class", "preview-stack")
					.children(
						Callout(h, "info", ["This workflow runs every weekday."]),
						Callout(h, "error", ["The workspace could not reach the API."]),
					)
			case "glyph":
				return row(
					statuses.map(({ glyph, label }) => h.span.attr("class", "glyph-sample").children(GlyphView(h, glyph), label)),
				)
			case "themes": {
				// each palette's colors, as labels in their own color on a tinted pill
				const swatches = (name: string, palette: Readonly<Record<string, string>>) =>
					h.div.key(name).attrs({ class: "preview-row", role: "list", "aria-label": name }).children(
						Object.entries(palette).map(([key, value]) =>
							h.span.key(key).attrs({
								role: "listitem",
								class: "token-pill",
								style: `color: ${value}; background-color: color-mix(in srgb, ${value} 12%, transparent)`,
							}).children(key)),
					)
				return h.div.attr("class", "preview-stack").children(
					row([Button(h, { tone: "primary" }).children("Save changes"), Button(h).children("Cancel")]),
					swatches("Status", tokensOf(status)),
					swatches("Priority", tokensOf(priority)),
					swatches("Choice", tokensOf(choice)),
				)
			}
			case "controls":
				return h.div.attr("class", "preview-stack").children(
					FormField(h, { id: "preview-project-name", label: "Project name" }, (attrs) => [
						Input(h).attrs({ ...attrs, placeholder: "Operations" }),
					]),
					row([Button(h, { tone: "primary" }).children("Save changes"), Button(h).children("Cancel")]),
				)
			default:
				return h.p.attr("role", "status").children("See the source below for this component’s API.")
		}
	},
})
