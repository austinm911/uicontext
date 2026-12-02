import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { IssueWorkspace } from "../../../src/blocks/IssueWorkspace.ts"
import { Edit, Item, TITLE } from "../../../src/kit/Property.ts"
import type { Property } from "../../../src/kit/Property.ts"

const fields: ReadonlyArray<Property> = [
	{ key: "status", label: "Status", kind: "select", options: [
		{ value: "todo", label: "To do", tone: "gray" }, { value: "doing", label: "In progress", tone: "blue" },
		{ value: "review", label: "In review", tone: "purple" }, { value: "done", label: "Done", tone: "green" },
	] },
	{ key: "priority", label: "Priority", kind: "select", options: [
		{ value: "high", label: "High", tone: "orange" }, { value: "medium", label: "Medium", tone: "gray" },
	] },
	{ key: "assignee", label: "Assignee", kind: "person", options: [
		{ value: "maya", label: "Maya Chen", glyph: { _tag: "Person", id: "maya", name: "Maya Chen", agent: false } },
		{ value: "jules", label: "Jules Rivera", glyph: { _tag: "Person", id: "jules", name: "Jules Rivera", agent: false } },
	] },
]
const issues: ReadonlyArray<Item> = [
	{ id: "42", prefix: "ENG-42", title: "Fix CSV export for filtered views", values: { status: "doing", priority: "high", assignee: "maya" } },
	{ id: "39", prefix: "ENG-39", title: "Add a shortcut for quick search", values: { status: "review", priority: "medium", assignee: "jules" } },
	{ id: "35", prefix: "ENG-35", title: "Review webhook retries", values: { status: "todo", priority: "medium", assignee: "maya" } },
	{ id: "31", prefix: "ENG-31", title: "Show run duration in activity", values: { status: "done", priority: "medium", assignee: "jules" } },
	{ id: "28", prefix: "ENG-28", title: "Improve the empty project state", values: { status: "todo", priority: "medium", assignee: null } },
]
const descriptions = {
	"42": "Exporting a filtered view currently includes every row. The export should use the same filter and sort as the table.\n\n- Apply the current filters before exporting.\n- Preserve visible column order.\n- Cover an empty result in the export test.",
	"39": "Open quick search with the same shortcut from any workspace page.",
	"35": "Review retry intervals and make sure the final failure appears in run history.",
	"31": "Show elapsed time on completed workflow runs.",
	"28": "Help new teams create their first issue from the empty project view.",
}
const Message = UiSchema.TaggedEnum({ Edited: Edit.fields })

export const IssueWorkspacePreview = Html.component({
	name: "IssueWorkspacePreview",
	model: Schema.Struct({ issues: Schema.Array(Item) }),
	message: Message,
}).make({
	init: () => ({ issues }),
	update: { Edited: ($, { item, key, value }) => $.evolve({ issues: (issues) => issues.map((issue) =>
		issue.id !== item ? issue : key === TITLE ? { ...issue, title: String(value ?? "") } : { ...issue, values: { ...issue.values, [key]: value } },
	) }) },
	view: (h, { issues }) => IssueWorkspace(h, {
		props: { workspace: "Fieldwork / Engineering", issues, fields, descriptions },
		onEmit: { RequestedOpen: () => undefined, RequestedEdit: ({ request, item, key, value }) => Message.Edited({ request, item, key, value }), RequestedAction: () => undefined },
	}),
})
