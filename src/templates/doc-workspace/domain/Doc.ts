import { Query } from "@effect/ui"
import { Schema } from "effect"
import type { Actor } from "../../../domain/Actor.ts"
import { Item, type Property, Value } from "../../../domain/Record.ts"
import { Block, Range } from "../../../kit/Blocks.ts"
import { CommentThread } from "../../../kit/Comments.ts"
import { EditorComment } from "../../../kit/Editor.ts"
import type { DatabaseView } from "../../../kit/InlineDatabase.ts"
import { PageSection, TreePage } from "../../../kit/PageTree.ts"
import { type RoleOption, ShareEntry } from "../../../kit/Share.ts"

// The doc workspace's nouns. A page has a place in the tree, a header (icon, cover, title and, for a
// page that is a record, its properties) and a body of blocks. A database block shows a collection
// of records. Comments are threads anchored to a range of a page's text. The fields, roles and
// people below are configuration the app owns.

/** A page with its body. */
export const Page = Schema.Struct({
	...TreePage.fields,
	cover: Schema.optional(Schema.String),
	blocks: Schema.Array(Block),
	/** a page that is a record in a database */
	record: Schema.optional(Item),
})
export type Page = typeof Page.Type

/** The records an inline database shows, its title and the view it shows them in. */
export const Collection = Schema.Struct({ title: Schema.String, items: Schema.Array(Item), view: Schema.String })
export type Collection = typeof Collection.Type

/** The sidebar's tree: every page without its body, the starred ones, and how many are in the trash. */
export const Workspace = Schema.Struct({
	pages: Schema.Array(TreePage),
	favorites: Schema.Array(Schema.String),
	trashed: Schema.Number,
})
export type Workspace = typeof Workspace.Type

/** Who the page is shared with, and what everyone else in the workspace may do. */
export const Sharing = Schema.Struct({ entries: Schema.Array(ShareEntry), general: Schema.String })
export type Sharing = typeof Sharing.Type

/** A page that links here, with the words around its link. */
export const Backlink = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	icon: Schema.optional(Schema.String),
	/** the linking block's text */
	excerpt: Schema.String,
})
export type Backlink = typeof Backlink.Type

/** One page as the editor opens it: the page, the databases in it, its comments and its backlinks. */
export const PageDetail = Schema.Struct({
	page: Page,
	collections: Schema.Record(Schema.String, Collection),
	threads: Schema.Array(CommentThread),
	anchors: Schema.Array(EditorComment),
	sharing: Sharing,
	/** when it last changed */
	editedAt: Schema.String,
	/** the pages that link here, in tree order */
	linkedFrom: Schema.Array(Backlink),
})
export type PageDetail = typeof PageDetail.Type

/** A page in the trash, with the subpages it took along. */
export const TrashEntry = Schema.Struct({ page: Page, children: Schema.Array(Page), deletedAt: Schema.String })
export type TrashEntry = typeof TrashEntry.Type

/** A change to a page's header or body. `null` clears the icon or the cover. */
export const PagePatch = Schema.Struct({
	title: Schema.optional(Schema.String),
	icon: Schema.optional(Schema.NullOr(Schema.String)),
	cover: Schema.optional(Schema.NullOr(Schema.String)),
	blocks: Schema.optional(Schema.Array(Block)),
})
export type PagePatch = typeof PagePatch.Type

/** Where a page goes: under `parent`, or at the top of `section`, before `before`. */
export const PageMove = Schema.Struct({
	page: Schema.String,
	parent: Schema.NullOr(Schema.String),
	section: PageSection,
	before: Schema.NullOr(Schema.String),
})
export type PageMove = typeof PageMove.Type

/** A comment to post: on a thread, or a new thread on the quoted range. */
export const NewComment = Schema.Struct({
	page: Schema.String,
	thread: Schema.NullOr(Schema.String),
	body: Schema.String,
	anchor: Schema.NullOr(Schema.Struct({ range: Range, quote: Schema.String })),
})
export type NewComment = typeof NewComment.Type

export const RecordValue = Value

export class PageNotFound extends Schema.TaggedError<PageNotFound>()("PageNotFound", { id: Schema.String }) {}

/** The tree: titles, icons, places, favorites and the trash count. */
export const TreeTag = Query.Tag("doc-workspace/tree")
/** Every open page, its databases and its comments. */
export const PagesTag = Query.Tag("doc-workspace/pages")
/** The trash. */
export const TrashTag = Query.Tag("doc-workspace/trash")

/** The page the workspace opens on. */
export const homePage = "p-spec"

/** The person using the app. With sign-in, this comes from the session. */
export const me: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
export const people: ReadonlyArray<Actor> = [
	me,
	{ id: "ana", name: "Ana Ruiz", kind: "person" },
	{ id: "theo", name: "Theo Robinson", kind: "person" },
	{ id: "iris", name: "Iris Park", kind: "person" },
	{ id: "scribe", name: "Scribe", kind: "agent" },
]

/** The public address of a page, for "Copy link" and the share dialog. */
export const pageLink = (id: string) => `https://fieldnotes.example/${id}`

export const pageFields: ReadonlyArray<Property> = [
	{ key: "status", label: "Status", kind: "select", options: [
		{ value: "draft", label: "Draft", tone: "gray" }, { value: "review", label: "In review", tone: "orange" }, { value: "approved", label: "Approved", tone: "green" },
	] },
	{ key: "owner", label: "Owner", kind: "person", options: people.filter((a) => a.kind === "person").map((a) => ({ value: a.id, label: a.name })) },
	{ key: "target", label: "Target date", kind: "date" },
	{ key: "team", label: "Teams", kind: "multiSelect", options: [
		{ value: "editor", label: "Editor", tone: "blue" }, { value: "platform", label: "Platform", tone: "purple" },
	] },
]

export const taskFields: ReadonlyArray<Property> = [
	{ key: "status", label: "Status", kind: "select", options: [
		{ value: "todo", label: "Not started", tone: "gray" }, { value: "doing", label: "In progress", tone: "blue" }, { value: "done", label: "Done", tone: "green" },
	] },
	{ key: "owner", label: "Owner", kind: "person", options: people.filter((a) => a.kind === "person").map((a) => ({ value: a.id, label: a.name })) },
	{ key: "due", label: "Due", kind: "date" },
]
/** The task database's view: which columns show, in what order and how wide. */
export const taskView = { order: ["status", "owner", "due"], widths: { status: 130, owner: 150, due: 110 } }

export const taskViews: ReadonlyArray<DatabaseView> = [
	{ id: "all", label: "All tasks", layout: "table" },
	{ id: "mine", label: "My tasks", layout: "table" },
	{ id: "board", label: "Board", layout: "board" },
]

export const roles: ReadonlyArray<RoleOption> = [
	{ value: "view", label: "Can view" },
	{ value: "comment", label: "Can comment" },
	{ value: "edit", label: "Can edit" },
	{ value: "full", label: "Full access", description: "Edit, share and delete" },
]
