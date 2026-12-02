import { Query } from "@effect/ui"
import { Schema } from "effect"
import type { Actor } from "../../../domain/Actor.ts"
import { Item, SavedView, Value, View, type FieldShortcut, type Property } from "../../../domain/Record.ts"
import { ActivityEntry } from "../../../kit/Activity.ts"
import { Block } from "../../../kit/Blocks.ts"
import { CommentThread } from "../../../kit/Comments.ts"

// The issue tracker's nouns. An issue is a Record (`Item`): a title, a prefix such as ENG-42 and its
// field values. The fields, their choices and the keyboard shortcuts are configuration the app owns;
// change them here and every view, board column and picker follows.

export const Issue = Item
export type Issue = Item

/** An issue as its page shows it: the description's blocks, the discussion, and what changed. */
export const IssueDetail = Schema.Struct({
	issue: Item,
	description: Schema.Array(Block),
	/** each top-level comment with its replies */
	threads: Schema.Array(CommentThread),
	/** oldest first */
	activity: Schema.Array(ActivityEntry),
})
export type IssueDetail = typeof IssueDetail.Type

/** A comment to post: a reply in `thread`, or a new thread when it's null. */
export const NewComment = Schema.Struct({ issue: Schema.String, thread: Schema.NullOr(Schema.String), body: Schema.String })
export type NewComment = typeof NewComment.Type

/** What a new issue starts with: a title, its fields, and a description in Markdown. */
export const NewIssue = Schema.Struct({ title: Schema.String, values: Schema.Record(Schema.String, Value), description: Schema.optional(Schema.String) })
export type NewIssue = typeof NewIssue.Type

/** One field change on one issue. */
export const IssueEdit = Schema.Struct({ id: Schema.String, key: Schema.String, value: Value })
export type IssueEdit = typeof IssueEdit.Type

/** A saved view to store: a new one (id null) or a change to an existing one. */
export const ViewDraft = Schema.Struct({ id: Schema.NullOr(Schema.String), label: Schema.String, view: View })
export type ViewDraft = typeof ViewDraft.Type

export class IssueNotFound extends Schema.TaggedError<IssueNotFound>()("IssueNotFound", { id: Schema.String }) {}

/** The backend refused a change: `reason` is the sentence to show. */
export class IssueRefused extends Schema.TaggedError<IssueRefused>()("IssueRefused", { reason: Schema.String }) {}

/** Every query of issues carries this tag; a write invalidates it. */
export const IssuesTag = Query.Tag("issue-tracker/issues")
/** Every query of saved views carries this tag. */
export const ViewsTag = Query.Tag("issue-tracker/views")

export { SavedView }

export const people = [
	{ value: "maya", label: "Maya Chen", glyph: { _tag: "Person", id: "maya", name: "Maya Chen", agent: false } },
	{ value: "elliot", label: "Elliot James", glyph: { _tag: "Person", id: "elliot", name: "Elliot James", agent: false } },
	{ value: "noor", label: "Noor Patel", glyph: { _tag: "Person", id: "noor", name: "Noor Patel", agent: false } },
] as const

export const issueFields: ReadonlyArray<Property> = [
	{ key: "status", label: "Status", kind: "select", options: [
		{ value: "started", label: "In progress", glyph: { _tag: "Ring", progress: .5, color: "#f59e0b", label: "In progress" } },
		{ value: "planned", label: "Planned", glyph: { _tag: "Ring", progress: 0, color: "#a1a1aa", label: "Planned" } },
		{ value: "done", label: "Done", glyph: { _tag: "Ring", progress: 1, color: "#6366f1", mark: "check", label: "Done" } },
	] },
	{ key: "priority", label: "Priority", kind: "select", options: [
		{ value: "high", label: "High", glyph: { _tag: "Bars", level: 3, label: "High" } },
		{ value: "normal", label: "Normal", glyph: { _tag: "Bars", level: 2, label: "Normal" } },
		{ value: "low", label: "Low", glyph: { _tag: "Bars", level: 1, label: "Low" } },
	] },
	{ key: "label", label: "Label", kind: "select", options: [
		{ value: "bug", label: "Bug", tone: "red" }, { value: "product", label: "Product", tone: "blue" }, { value: "infra", label: "Infrastructure", tone: "gray" },
	] },
	{ key: "assignee", label: "Assignee", kind: "person", empty: "No assignee", options: people },
	{ key: "estimate", label: "Estimate", kind: "number", empty: "No estimate", emptyAs: "dash" },
	{ key: "due", label: "Due", kind: "date" },
]

/** s, p, a and l change a field on the focused issue, or on every selected one. */
export const issueShortcuts: ReadonlyArray<FieldShortcut & { readonly label: string }> = [
	{ key: "s", field: "status", label: "Status" },
	{ key: "p", field: "priority", label: "Priority" },
	{ key: "a", field: "assignee", label: "Assignee" },
	{ key: "l", field: "label", label: "Label" },
]

/** The person using the app. With sign-in, this comes from the session. */
export const me = { id: "maya", name: "Maya Chen", meta: "Engineering" } as const

/** Everyone who can be assigned or mentioned, as actors. */
export const members: ReadonlyArray<Actor> = people.map((p) => ({ id: p.value, name: p.label, kind: "person" as const }))
export const meActor: Actor = { id: me.id, name: me.name, kind: "person" }
