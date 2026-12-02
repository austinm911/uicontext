import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Button } from "../../Button.ts"
import { Item, Outcome } from "../../kit/Property.ts"
import { Block, type Embed, insertDatabase, newBlockId, Range } from "../../kit/Blocks.ts"
import { Breadcrumbs } from "../../kit/Breadcrumbs.ts"
import { Comments, CommentThread } from "../../kit/Comments.ts"
import { Editor, EditorComment } from "../../kit/Editor.ts"
import { InlineDatabase } from "../../kit/InlineDatabase.ts"
import { ancestorsOf, movePage, PageSection, PageTree, trailOf, TreePage } from "../../kit/PageTree.ts"
import { PageTitle } from "../../kit/PageTitle.ts"
import { Share, ShareEntry } from "../../kit/Share.ts"
import { Table } from "../../kit/Table.ts"
import { Sheet } from "../../Sheet.ts"
import { sx } from "../../Sx.ts"
import { color, font, motion, radius, space } from "../../tokens.stylex.ts"
import {
	anchorsSeed,
	favoritesSeed,
	me,
	mentionOptions,
	type Page,
	pageFields,
	pagesSeed,
	people,
	roles,
	shareSeed,
	taskColumns,
	taskFields,
	tasksSeed,
	taskViews,
	threadsSeed,
	trashSeed,
} from "./DocWorkspace.data.ts"
import { StarterIcon, sampleNow, starter, starterClock } from "./StarterShell.ts"

// A doc workspace: a page tree in the sidebar (favorites, workspace and private pages), breadcrumbs
// that follow it, and a page with a cover, an icon, a big title and its properties, then blocks you
// move with their handles, `/` to insert anything, an inline database of tasks, mentions, and
// comments on the text. Share the page, or move pages to the trash and restore them.
//
// Everything lives in this component's Model so the starter runs on its own: replace the reads and
// writes in `update` with your own data service. `update` stays pure: new comments and trashed pages
// are stamped with `model.now`, which the starter clock moves forward.

const PageSchema = Schema.Struct({
	...TreePage.fields,
	cover: Schema.optional(Schema.String),
	blocks: Schema.Array(Block),
	record: Schema.optional(Item),
})
const Collection = Schema.Struct({ title: Schema.String, items: Schema.Array(Item), view: Schema.String })
const Anchor = Schema.Struct({ page: Schema.String, comment: EditorComment })

const Message = UiSchema.TaggedEnum({
	Ticked: { now: Schema.String },
	// the tree and the trail
	OpenedPage: { page: Schema.String },
	CreatedPage: { parent: Schema.NullOr(Schema.String), section: PageSection },
	RenamedPage: { page: Schema.String, title: Schema.String },
	MovedPage: { page: Schema.String, parent: Schema.NullOr(Schema.String), section: PageSection, before: Schema.NullOr(Schema.String) },
	FavoritedPage: { page: Schema.String, favorite: Schema.Boolean },
	DuplicatedPage: { page: Schema.String },
	TrashedPage: { page: Schema.String },
	CopiedPageLink: { page: Schema.String },
	ToggledPages: { open: Schema.Boolean },
	// the page
	EditedTitle: { title: Schema.String },
	ChoseIcon: { icon: Schema.NullOr(Schema.String) },
	ChoseCover: { cover: Schema.NullOr(Schema.String) },
	EditedBody: { blocks: Schema.Array(Block) },
	ChoseEditorCommand: { command: Schema.String, block: Schema.String },
	AskedToComment: { range: Range, text: Schema.String },
	OpenedComment: { comment: Schema.String },
	// the database
	PickedDatabaseView: { block: Schema.String, view: Schema.String },
	RenamedDatabase: { block: Schema.String, title: Schema.String },
	AddedRecord: { block: Schema.String },
	EditedRecord: { block: Schema.String, item: Schema.String, key: Schema.String, value: Schema.Union([Schema.Null, Schema.String, Schema.Number, Schema.Boolean, Schema.Array(Schema.String)]) },
	// comments
	ToggledComments: {},
	ShowedAllComments: {},
	PostedComment: { request: Schema.String, thread: Schema.NullOr(Schema.String), body: Schema.String },
	EditedComment: { comment: Schema.String, body: Schema.String },
	DeletedComment: { comment: Schema.String },
	ResolvedThread: { thread: Schema.String, resolved: Schema.Boolean },
	// sharing and the trash
	ToggledShare: { open: Schema.Boolean },
	ChangedShareRole: { id: Schema.String, role: Schema.String },
	RemovedShareEntry: { id: Schema.String },
	ChangedGeneralAccess: { value: Schema.String },
	ToggledTrash: { open: Schema.Boolean },
	RestoredPage: { page: Schema.String },
	DeletedForever: { page: Schema.String },
})
type Message = typeof Message.Type

const Model = Schema.Struct({
	now: Schema.String,
	pages: Schema.Array(PageSchema),
	favorites: Schema.Array(Schema.String),
	trash: Schema.Array(Schema.Struct({ page: PageSchema, children: Schema.Array(PageSchema), deletedAt: Schema.String })),
	current: Schema.String,
	pagesOpen: Schema.Boolean,
	collections: Schema.Record(Schema.String, Collection),
	threads: Schema.Array(Schema.Struct({ page: Schema.String, thread: CommentThread })),
	anchors: Schema.Array(Anchor),
	active: Schema.NullOr(Schema.String),
	commentsOpen: Schema.Boolean,
	draft: Schema.NullOr(Schema.Struct({ range: Range, quote: Schema.String })),
	outcomes: Schema.Array(Outcome),
	sharing: Schema.Boolean,
	share: Schema.Array(ShareEntry),
	general: Schema.String,
	trashOpen: Schema.Boolean,
	next: Schema.Number,
})
type Model = typeof Model.Type

/** Copies a page's link. Nothing to report. */
const CopyPageLink = Command.make("DocWorkspace.CopyPageLink", { args: { text: Schema.String } }, ({ text }) =>
	Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(Effect.ignore, Effect.as(Component.noop)),
)

const pageLink = (id: string) => `https://fieldnotes.example/${id}`
const editorId = (page: string) => `page-body-${page}`
const descendants = (pages: ReadonlyArray<Page>, id: string) => pages.filter((p) => ancestorsOf(pages, p.id).includes(id))
const day = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })

const styles = stylex.create({
	frame: {
		display: "grid",
		gridTemplateColumns: { default: "15rem minmax(0, 1fr)", "@container (max-width: 760px)": "minmax(0, 1fr)" },
		minHeight: 680,
	},
	side: {
		display: { default: "flex", "@container (max-width: 760px)": "none" },
		flexDirection: "column",
		gap: space.lg,
		minWidth: 0,
		padding: space.md,
		paddingTop: space.lg,
		borderInlineEndWidth: 1,
		borderInlineEndStyle: "solid",
		borderInlineEndColor: color.line,
		backgroundColor: color.app,
	},
	sheetTree: { display: "flex", flexDirection: "column", gap: space.lg },
	sideFoot: { display: "flex", flexDirection: "column", gap: space.px, marginTop: "auto", paddingTop: space.md, borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	sideButton: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		height: 30,
		paddingInline: space.md,
		borderWidth: 0,
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg },
		fontFamily: "inherit",
		fontSize: font.base,
		textAlign: "start",
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	sideCount: { marginInlineStart: "auto", color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	main: { display: "flex", flexDirection: "column", minWidth: 0, backgroundColor: color.panel },
	bar: {
		position: "relative",
		zIndex: 4,
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: space.md,
		minHeight: 48,
		paddingInline: space.md,
		backgroundColor: `color-mix(in srgb, ${color.panel} 92%, transparent)`,
		backdropFilter: "blur(8px)",
	},
	barLeft: { display: "flex", alignItems: "center", gap: space.xs, minWidth: 0, overflow: "hidden" },
	barRight: { display: "flex", alignItems: "center", gap: space.xs, flexShrink: 0 },
	edited: { color: color.faint, fontSize: font.sm, marginInlineEnd: space.sm, display: { default: "inline", "@container (max-width: 760px)": "none" } },
	pagesButton: { display: { default: "none", "@container (max-width: 760px)": "inline-flex" } },
	iconButton: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		gap: space.xs,
		height: 30,
		minWidth: 30,
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.muted, ":hover": color.fg },
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: 500,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	iconButtonOn: { backgroundColor: color.selected, color: color.fg },
	body: {
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr)",
		alignItems: "start",
		minWidth: 0,
		flexGrow: 1,
	},
	bodyWithPanel: { gridTemplateColumns: { default: "minmax(0, 1fr) 320px", "@container (max-width: 1100px)": "minmax(0, 1fr)" } },
	doc: { minWidth: 0, paddingBottom: 120 },
	column: {
		boxSizing: "border-box",
		width: "100%",
		maxWidth: 832,
		marginInline: "auto",
		paddingInline: { default: 56, "@container (max-width: 760px)": space.xl },
		paddingTop: space.lg,
	},
	panel: {
		position: { default: "sticky", "@container (max-width: 1100px)": "relative" },
		top: space.lg,
		order: { default: 0, "@container (max-width: 1100px)": -1 },
		display: "flex",
		flexDirection: "column",
		gap: space.md,
		minWidth: 0,
		maxHeight: { default: "calc(100vh - 64px)", "@container (max-width: 1100px)": "none" },
		overflowY: "auto",
		margin: { default: 0, "@container (max-width: 1100px)": space.md },
		padding: space.lg,
		borderInlineStartWidth: { default: 1, "@container (max-width: 1100px)": 0 },
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.line,
		borderRadius: { default: 0, "@container (max-width: 1100px)": radius.lg },
		boxShadow: { default: "none", "@container (max-width: 1100px)": `inset 0 0 0 1px ${color.line}` },
		backgroundColor: { default: color.panel, "@container (max-width: 1100px)": color.raised },
	},
	panelHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md },
	panelTitle: { margin: 0, fontSize: font.base, fontWeight: 600 },
	quote: {
		margin: 0,
		paddingInlineStart: space.md,
		borderInlineStartWidth: 2,
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.caution,
		color: color.muted,
		fontSize: font.sm,
		lineHeight: 1.5,
	},
	link: {
		alignSelf: "flex-start",
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: color.muted,
		fontFamily: "inherit",
		fontSize: font.sm,
		textDecorationLine: "underline",
		textUnderlineOffset: "0.2em",
		cursor: "pointer",
	},
	stage: { height: "var(--table-height)", minWidth: 0 },
	trashList: { display: "flex", flexDirection: "column", gap: space.xs, margin: 0, padding: 0, listStyle: "none" },
	trashRow: { display: "flex", alignItems: "center", gap: space.md, paddingBlock: space.sm, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	trashText: { display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0 },
	trashTitle: { fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	trashWhen: { color: color.faint, fontSize: font.xs },
	empty: { margin: 0, color: color.faint, fontSize: font.sm },
	brand: { display: "flex", alignItems: "center", gap: space.md, minHeight: 32, paddingInline: space.sm, fontSize: font.base, fontWeight: 600, letterSpacing: "-0.01em" },
})

const Glyph = <M>(h: Html.H<M>, d: string) =>
	h.svg
		.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })
		.children(h.path.attr("d", d))
const icons = {
	comment: "M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z",
	trash: "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5",
	menu: "M2.5 4.5h11M2.5 8h11M2.5 11.5h11",
	search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5",
}

/** A doc workspace: pages in a tree, a page with blocks, an inline database, comments, sharing and a trash. */
export const DocWorkspace = Html.component({
	name: "DocWorkspace",
	model: Model,
	message: Message,
	restore: false,
}).make({
	init: (): Model => ({
		now: sampleNow,
		pages: pagesSeed,
		favorites: favoritesSeed,
		trash: trashSeed.map(({ page, deletedAt }) => ({ page, children: [], deletedAt })),
		current: "p-spec",
		pagesOpen: false,
		collections: { tasks: { title: "Launch tasks", items: tasksSeed, view: "all" } },
		threads: threadsSeed.map((thread) => ({ page: "p-spec", thread })),
		anchors: anchorsSeed.map((comment) => ({ page: "p-spec", comment })),
		active: null,
		commentsOpen: false,
		draft: null,
		outcomes: [],
		sharing: false,
		share: shareSeed,
		general: "workspace",
		trashOpen: false,
		next: 1,
	}),
	subscriptions: () => [starterClock((now) => Message.Ticked({ now }))],
	update: ($, message) => {
		const m = $.model
		const editPage = (id: string, change: (page: Page) => Page) => $.evolve({ pages: (pages) => pages.map((p) => (p.id === id ? change(p) : p)) })
		const collectionOf = (block: string) => {
			const embed = m.pages.find((p) => p.id === m.current)?.blocks.find((b) => b.id === block)?.embed
			return embed === undefined ? undefined : embed.id
		}
		const editCollection = (block: string, change: (c: typeof Collection.Type) => typeof Collection.Type) => {
			const id = collectionOf(block)
			const found = id === undefined ? undefined : m.collections[id]
			return id === undefined || found === undefined ? m : $.evolve({ collections: (all) => ({ ...all, [id]: change(found) }) })
		}
		switch (message._tag) {
			case "Ticked":
				return $.evolve({ now: message.now })
			case "OpenedPage":
				return m.pages.some((p) => p.id === message.page)
					? $.evolve({ current: message.page, pagesOpen: false, active: null, draft: null })
					: m
			case "CreatedPage": {
				const id = `page-${m.next}`
				const page: Page = {
					id,
					title: "",
					blocks: [],
					...(message.parent === null ? { section: message.section } : { parent: message.parent }),
				}
				return $.evolve({ pages: (pages) => [...pages, page], current: id, next: (n) => n + 1, pagesOpen: false })
			}
			case "RenamedPage":
				return editPage(message.page, (p) => ({ ...p, title: message.title }))
			case "MovedPage":
				return $.evolve({ pages: (pages) => movePage(pages, message) as ReadonlyArray<Page> })
			case "FavoritedPage":
				return $.evolve({
					favorites: (favorites) =>
						message.favorite ? [...favorites.filter((f) => f !== message.page), message.page] : favorites.filter((f) => f !== message.page),
				})
			case "DuplicatedPage": {
				const source = m.pages.find((p) => p.id === message.page)
				if (source === undefined) return m
				const copy: Page = { ...source, id: `page-${m.next}`, title: `${source.title || "Untitled"} (copy)` }
				const at = m.pages.indexOf(source) + 1
				return $.evolve({ pages: (pages) => [...pages.slice(0, at), copy, ...pages.slice(at)], next: (n) => n + 1 })
			}
			case "TrashedPage": {
				const page = m.pages.find((p) => p.id === message.page)
				if (page === undefined) return m
				const children = descendants(m.pages, page.id)
				const gone = new Set([page.id, ...children.map((c) => c.id)])
				const rest = m.pages.filter((p) => !gone.has(p.id))
				const current = gone.has(m.current) ? (page.parent ?? rest[0]?.id ?? m.current) : m.current
				return $.evolve({
					pages: rest,
					favorites: (favorites) => favorites.filter((f) => !gone.has(f)),
					trash: (trash) => [{ page, children, deletedAt: m.now }, ...trash],
					current,
				})
			}
			case "CopiedPageLink":
				return $.run(CopyPageLink.make({ text: pageLink(message.page) }))
			case "ToggledPages":
				return $.evolve({ pagesOpen: message.open })
			case "EditedTitle":
				return editPage(m.current, (p) => ({ ...p, title: message.title }))
			case "ChoseIcon":
				return editPage(m.current, (p) => {
					const { icon: _, ...rest } = p
					return message.icon === null ? rest : { ...p, icon: message.icon }
				})
			case "ChoseCover":
				return editPage(m.current, (p) => {
					const { cover: _, ...rest } = p
					return message.cover === null ? rest : { ...p, cover: message.cover }
				})
			case "EditedBody":
				return editPage(m.current, (p) => ({ ...p, blocks: message.blocks }))
			case "ChoseEditorCommand": {
				if (message.command !== "database") return m
				const page = m.pages.find((p) => p.id === m.current)
				if (page === undefined) return m
				const id = `db-${m.next}`
				const embed: Embed = { kind: "database", id, title: "Untitled database" }
				const edit = insertDatabase(page.blocks, message.block, embed, () => `${id}-${newBlockId()}`)
				return $.evolve({
					pages: (pages) => pages.map((p) => (p.id === page.id ? { ...p, blocks: edit.blocks } : p)),
					collections: (all) => ({ ...all, [id]: { title: "Untitled database", items: [], view: "all" } }),
					next: (n) => n + 1,
				})
			}
			case "AskedToComment":
				return $.evolve({ draft: { range: message.range, quote: message.text }, commentsOpen: true, active: null })
			case "OpenedComment":
				return $.evolve({ active: message.comment, commentsOpen: true, draft: null })
			case "PickedDatabaseView":
				return editCollection(message.block, (c) => ({ ...c, view: message.view }))
			case "RenamedDatabase":
				return editCollection(message.block, (c) => ({ ...c, title: message.title }))
			case "AddedRecord": {
				const collection = collectionOf(message.block)
				const found = collection === undefined ? undefined : m.collections[collection]
				if (collection === undefined || found === undefined) return m
				const item = { id: `record-${m.next}`, title: "New task", values: { status: "todo", owner: me.id } }
				return $.evolve({ collections: (all) => ({ ...all, [collection]: { ...found, items: [...found.items, item] } }), next: (n) => n + 1 })
			}
			case "EditedRecord":
				return editCollection(message.block, (c) => ({
					...c,
					items: c.items.map((item) =>
						item.id !== message.item ? item : message.key === "title" ? { ...item, title: String(message.value ?? "") } : { ...item, values: { ...item.values, [message.key]: message.value } },
					),
				}))
			case "ToggledComments":
				return $.evolve({ commentsOpen: !m.commentsOpen, active: null, draft: null })
			case "ShowedAllComments":
				return $.evolve({ active: null, draft: null })
			case "PostedComment": {
				const comment = { id: `comment-${m.next}`, actor: me, at: m.now, body: message.body, mine: true }
				const settled = $.evolve({ outcomes: (o) => [...o, { _tag: "Accepted" as const, request: message.request }], next: (n) => n + 1 })
				if (message.thread !== null) {
					return settled.evolve({
						threads: (threads) =>
							threads.map((t) => (t.thread.id === message.thread ? { ...t, thread: { ...t.thread, comments: [...t.thread.comments, comment] } } : t)),
					})
				}
				const draft = m.draft
				if (draft === null) return settled
				const id = `thread-${m.next}`
				return settled.evolve({
					threads: (threads) => [...threads, { page: m.current, thread: { id, quote: draft.quote, comments: [comment] } }],
					anchors: (anchors) => [...anchors, { page: m.current, comment: { id, range: draft.range, count: 1 } }],
					draft: null,
					active: id,
				})
			}
			case "EditedComment":
				return $.evolve({
					threads: (threads) =>
						threads.map((t) => ({ ...t, thread: { ...t.thread, comments: t.thread.comments.map((c) => (c.id === message.comment ? { ...c, body: message.body } : c)) } })),
				})
			case "DeletedComment":
				return $.evolve({
					threads: (threads) => threads.map((t) => ({ ...t, thread: { ...t.thread, comments: t.thread.comments.filter((c) => c.id !== message.comment) } })),
				})
			case "ResolvedThread":
				return $.evolve({
					threads: (threads) => threads.map((t) => (t.thread.id === message.thread ? { ...t, thread: { ...t.thread, resolved: message.resolved } } : t)),
					anchors: (anchors) => anchors.map((a) => (a.comment.id === message.thread ? { ...a, comment: { ...a.comment, resolved: message.resolved } } : a)),
					active: message.resolved && m.active === message.thread ? null : m.active,
				})
			case "ToggledShare":
				return $.evolve({ sharing: message.open })
			case "ChangedShareRole":
				return $.evolve({ share: (entries) => entries.map((e) => (e.id === message.id ? { ...e, role: message.role } : e)) })
			case "RemovedShareEntry":
				return $.evolve({ share: (entries) => entries.filter((e) => e.id !== message.id) })
			case "ChangedGeneralAccess":
				return $.evolve({ general: message.value })
			case "ToggledTrash":
				return $.evolve({ trashOpen: message.open })
			case "RestoredPage": {
				const entry = m.trash.find((t) => t.page.id === message.page)
				if (entry === undefined) return m
				// back where it was, or at the top of its section when its parent is gone too
				const parent = entry.page.parent
				const page: Page = parent !== undefined && parent !== null && !m.pages.some((p) => p.id === parent) ? { ...entry.page, parent: null, section: "workspace" } : entry.page
				return $.evolve({ pages: (pages) => [...pages, page, ...entry.children], trash: (trash) => trash.filter((t) => t !== entry), current: page.id, trashOpen: false })
			}
			case "DeletedForever":
				return $.evolve({ trash: (trash) => trash.filter((t) => t.page.id !== message.page) })
		}
	},
	view: (h, model) => {
		const page = model.pages.find((p) => p.id === model.current) ?? model.pages[0]
		const tree = (key: string) =>
			PageTree(h, {
				key,
				props: { label: "Pages", agentId: `pages:${key}`, pages: model.pages, favorites: model.favorites, current: page?.id ?? null },
				onEmit: {
					RequestedOpen: ({ page }) => Message.OpenedPage({ page }),
					RequestedCreate: ({ parent, section }) => Message.CreatedPage({ parent, section }),
					RequestedRename: ({ page, title }) => Message.RenamedPage({ page, title }),
					RequestedMove: (move) => Message.MovedPage(move),
					RequestedFavorite: ({ page, favorite }) => Message.FavoritedPage({ page, favorite }),
					RequestedDuplicate: ({ page }) => Message.DuplicatedPage({ page }),
					RequestedDelete: ({ page }) => Message.TrashedPage({ page }),
					RequestedCopyLink: ({ page }) => Message.CopiedPageLink({ page }),
					Expanded: () => undefined,
				},
			})
		const sideFoot = h.div.attrs(sx(styles.sideFoot)).children(
			h.button
				.attrs({ type: "button", ...sx(styles.sideButton) })
				.on("click", Message.ToggledTrash({ open: true }))
				.children(Glyph(h, icons.trash), "Trash", model.trash.length > 0 && h.span.attrs(sx(styles.sideCount)).children(String(model.trash.length))),
			h.div.attrs(sx(styles.sideButton)).children(StarterIcon(h, "person"), me.name),
		)
		const threads = model.threads.filter((t) => t.page === page?.id)
		const anchors = model.anchors.filter((a) => a.page === page?.id).map((a) => {
			const thread = threads.find((t) => t.thread.id === a.comment.id)?.thread
			return { ...a.comment, count: thread?.comments.length ?? a.comment.count ?? 1, ...(thread?.resolved === true ? { resolved: true } : {}) }
		})
		const open = threads.filter((t) => t.thread.resolved !== true)
		const shown = model.active === null ? threads.map((t) => t.thread) : threads.filter((t) => t.thread.id === model.active).map((t) => t.thread)
		const databases = (page?.blocks ?? []).filter((b) => b.type === "database" && b.embed !== undefined)
		return h.section.attrs({ "aria-label": "Fieldnotes docs workspace", ...sx(starter.root) }).children(
			h.div.attrs(sx(styles.frame)).children(
				h.aside.attrs(sx(styles.side)).children(
					h.div.attrs(sx(styles.brand)).children(h.span.attrs({ "aria-hidden": "true", ...sx(starter.mark) }).children("F"), "Fieldnotes"),
					h.nav.attrs({ "aria-label": "Pages" }).children(tree("side")),
					sideFoot,
				),
				h.div.attrs(sx(styles.main)).children(
					h.header.attrs(sx(styles.bar)).children(
						h.div.attrs(sx(styles.barLeft)).children(
							h.button
								.attrs({ type: "button", "aria-label": "Show pages", ...sx(styles.iconButton, styles.pagesButton) })
								.on("click", Message.ToggledPages({ open: true }))
								.children(Glyph(h, icons.menu)),
							page !== undefined &&
								Breadcrumbs(h, {
									props: { trail: trailOf(model.pages, page.id), max: 3 },
									onEmit: { RequestedOpen: ({ id }) => Message.OpenedPage({ page: id }) },
								}),
						),
						h.div.attrs(sx(styles.barRight)).children(
							h.span.attrs(sx(styles.edited)).children("Edited just now"),
							h.button
								.attrs({
									type: "button",
									"aria-pressed": String(model.commentsOpen),
									"aria-label": `Comments, ${open.length} open`,
									title: "Comments",
									...sx(styles.iconButton, model.commentsOpen && styles.iconButtonOn),
								})
								.on("click", Message.ToggledComments())
								.children(Glyph(h, icons.comment), open.length > 0 && String(open.length)),
							Button(h, { size: "sm", tone: "primary" }).on("click", Message.ToggledShare({ open: true })).children("Share"),
						),
					),
					page === undefined
						? h.p.attrs(sx(styles.empty)).children("No pages. Restore one from the trash or add one.")
						: h.div.attrs(sx(styles.body, model.commentsOpen && styles.bodyWithPanel)).children(
								h.article.key(page.id).attrs(sx(styles.doc)).children(
									PageTitle(h, {
										key: page.id,
										props: {
											id: page.id,
											title: page.title,
											icon: page.icon ?? null,
											cover: page.cover ?? null,
											body: editorId(page.id),
											...(page.record === undefined ? {} : { record: { fields: pageFields, item: { ...page.record, title: page.title } } }),
										},
										onEmit: {
											RequestedTitle: ({ title }) => Message.EditedTitle({ title }),
											RequestedIcon: ({ icon }) => Message.ChoseIcon({ icon }),
											RequestedCover: ({ cover }) => Message.ChoseCover({ cover }),
										},
									}),
									h.div.attrs(sx(styles.column)).children(
										Editor(h, {
											key: page.id,
											props: {
												id: editorId(page.id),
												label: `${page.title || "Untitled"} content`,
												blocks: page.blocks,
												mentions: true,
												mentionOptions: mentionOptions(model.pages),
												commands: [{ id: "database", label: "Database", description: "A table of records inside the page.", group: "Databases", glyph: "▦", keywords: ["table", "records", "inline"] }],
												actions: [{ id: "comment", label: "Comment" }],
												comments: anchors,
												activeComment: model.active,
												held: model.draft?.range ?? null,
												blockLink: pageLink(page.id),
												emptyPlaceholder: "Write something, or press '/' for commands…",
											},
											onEmit: {
												Changed: ({ blocks }) => Message.EditedBody({ blocks }),
												ChoseCommand: ({ command, block }) => Message.ChoseEditorCommand({ command, block }),
												QueriedMention: () => undefined,
												RequestedAction: ({ action, range, text }) => (action === "comment" ? Message.AskedToComment({ range, text }) : undefined),
												OpenedLink: () => undefined,
												OpenedMention: ({ mention }) => (mention.kind === "page" ? Message.OpenedPage({ page: mention.id }) : undefined),
												OpenedComment: ({ comment }) => Message.OpenedComment({ comment }),
												Blurred: () => undefined,
											},
											slots: {
												databases: databases.map((block) => {
													const id = block.embed!.id
													const collection = model.collections[id] ?? { title: block.embed!.title, items: [], view: "all" }
													const items = collection.view === "mine" ? collection.items.filter((i) => i.values["owner"] === me.id) : collection.items
													return InlineDatabase(h, {
														key: block.id,
														props: { block: block.id, title: collection.title, views: taskViews, view: collection.view, count: items.length, create: "New task" },
														onEmit: {
															RequestedView: ({ block, view }) => Message.PickedDatabaseView({ block, view }),
															RequestedTitle: ({ block, title }) => Message.RenamedDatabase({ block, title }),
															RequestedOpen: () => undefined,
															RequestedCreate: ({ block }) => Message.AddedRecord({ block }),
														},
														slots: {
															view: h.div
																.attrs(sx(styles.stage))
																.style({ "--table-height": `${Math.max(3, items.length + 1) * 37 + 46}px` })
																.children(
																	Table(h, {
																		key: `${block.id}:${collection.view}`,
																		props: {
																			label: collection.title,
																			items,
																			properties: taskFields,
																			columns: taskColumns,
																			title: { label: "Task", width: 300 },
																			selectable: false,
																			resizable: true,
																			rowHeight: 37,
																		},
																		onEmit: {
																			RequestedEdit: ({ item, key, value }) => Message.EditedRecord({ block: block.id, item, key, value }),
																			RequestedOpen: () => undefined,
																			RequestedSort: () => undefined,
																			RequestedCreate: () => Message.AddedRecord({ block: block.id }),
																			RequestedAction: () => undefined,
																			RequestedAddColumn: () => undefined,
																			RequestedCellAction: () => undefined,
																			RequestedColumnAction: () => undefined,
																			ResizedColumn: () => undefined,
																			Selected: () => undefined,
																		},
																	}),
																),
														},
													})
												}),
											},
										}),
									),
								),
								model.commentsOpen &&
									h.aside.attrs({ "aria-label": "Comments", ...sx(styles.panel) }).children(
										h.div.attrs(sx(styles.panelHead)).children(
											h.h2.attrs(sx(styles.panelTitle)).children(model.draft !== null ? "New comment" : model.active !== null ? "Discussion" : "Comments"),
											h.button
												.attrs({ type: "button", "aria-label": "Close comments", ...sx(styles.iconButton) })
												.on("click", Message.ToggledComments())
												.children("✕"),
										),
										model.active !== null &&
											h.button.attrs({ type: "button", ...sx(styles.link) }).on("click", Message.ShowedAllComments()).children(`All comments (${threads.length})`),
										model.draft !== null && h.blockquote.attrs(sx(styles.quote)).children(model.draft.quote),
										Comments(h, {
											key: model.draft !== null ? "draft" : (model.active ?? "all"),
											props: {
												label: "Comments on this page",
												threads: model.draft !== null ? [] : shown,
												me,
												mentionables: people,
												newThread: model.draft !== null,
												outcomes: model.outcomes,
												now: model.now,
												timeZone: "UTC",
											},
											onEmit: {
												RequestedPost: ({ request, thread, body }) => Message.PostedComment({ request, thread, body }),
												RequestedEdit: ({ comment, body }) => Message.EditedComment({ comment, body }),
												RequestedDelete: ({ comment }) => Message.DeletedComment({ comment }),
												RequestedResolve: ({ thread, resolved }) => Message.ResolvedThread({ thread, resolved }),
												RequestedStop: () => undefined,
											},
										}),
										model.draft === null && threads.length === 0 && h.p.attrs(sx(styles.empty)).children("Select text and choose Comment to start a discussion."),
									),
							),
				),
			),
			Sheet(h, {
				key: "pages",
				open: model.pagesOpen,
				side: "left",
				size: "sm",
				title: "Pages",
				onRequestedClose: Message.ToggledPages({ open: false }),
				children: [h.div.attrs(sx(styles.sheetTree)).children(model.pagesOpen && tree("sheet"), sideFoot)],
			}),
			Sheet(h, {
				key: "trash",
				open: model.trashOpen,
				title: "Trash",
				description: "Pages stay here until you delete them forever.",
				onRequestedClose: Message.ToggledTrash({ open: false }),
				children: [
					model.trash.length === 0
						? h.p.attrs(sx(styles.empty)).children("The trash is empty.")
						: h.ul.attrs(sx(styles.trashList)).children(
								...model.trash.map(({ page: trashed, children, deletedAt }) =>
									h.li.key(trashed.id).attrs(sx(styles.trashRow)).children(
										h.span.attrs({ "aria-hidden": "true" }).children(trashed.icon ?? "📄"),
										h.span.attrs(sx(styles.trashText)).children(
											h.span.attrs(sx(styles.trashTitle)).children(trashed.title || "Untitled"),
											h.span.attrs(sx(styles.trashWhen)).children(
												`Deleted ${day.format(new Date(deletedAt))}${children.length > 0 ? `, with ${children.length} ${children.length === 1 ? "subpage" : "subpages"}` : ""}`,
											),
										),
										Button(h, { size: "sm" }).on("click", Message.RestoredPage({ page: trashed.id })).children("Restore"),
										Button(h, { size: "sm", emphasis: "ghost", tone: "danger" })
											.attr("aria-label", `Delete ${trashed.title || "Untitled"} forever`)
											.on("click", Message.DeletedForever({ page: trashed.id }))
											.children(Glyph(h, icons.trash)),
									),
								),
							),
				],
			}),
			Share(h, {
				props: {
					objectName: page?.title || "Untitled",
					roles,
					entries: model.share,
					can: ["manage"],
					layout: "dialog",
					open: model.sharing,
					link: pageLink(page?.id ?? ""),
					general: {
						value: model.general,
						role: "comment",
						options: [
							{ value: "restricted", label: "Only people invited", description: "Only the people above can open it" },
							{ value: "workspace", label: "Everyone at Fieldnotes", description: "Anyone in the workspace can comment" },
						],
					},
				},
				onEmit: {
					RequestedAdd: () => undefined,
					RequestedRole: ({ id, role }) => Message.ChangedShareRole({ id, role }),
					RequestedRemove: ({ id }) => Message.RemovedShareEntry({ id }),
					RequestedGeneral: ({ value }) => Message.ChangedGeneralAccess({ value }),
					RequestedInviteLink: () => undefined,
					RequestedClose: () => Message.ToggledShare({ open: false }),
				},
			}),
		)
	},
})
