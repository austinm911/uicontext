import type { Actor } from "../../domain/Actor.ts"
import { type Block, type Inline, makeBlock, mentionRef } from "../../kit/Blocks.ts"
import type { CommentThread } from "../../kit/Comments.ts"
import type { EditorComment, MentionOption } from "../../kit/Editor.ts"
import type { DatabaseView } from "../../kit/InlineDatabase.ts"
import type { TreePage } from "../../kit/PageTree.ts"
import type { Item, Property } from "../../kit/Property.ts"
import type { RoleOption, ShareEntry } from "../../kit/Share.ts"
import type { TableColumn } from "../../kit/Table.ts"

// The sample workspace: a product team's pages, a spec with a database of launch tasks, comments on
// its text, sharing and a trash. Replace it with your pages and records.

export const me: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
export const people: ReadonlyArray<Actor> = [
	me,
	{ id: "ana", name: "Ana Ruiz", kind: "person" },
	{ id: "theo", name: "Theo Robinson", kind: "person" },
	{ id: "iris", name: "Iris Park", kind: "person" },
	{ id: "scribe", name: "Scribe", kind: "agent" },
]

/** A page: its place in the tree, its header and its body. */
export interface Page extends TreePage {
	readonly cover?: string | undefined
	readonly blocks: ReadonlyArray<Block>
	/** a page that is a record in a database */
	readonly record?: Item | undefined
}

const text = (value: string, marks?: Inline["marks"]): Inline => (marks === undefined ? { text: value } : { text: value, marks })
const person = (id: string, name: string): Inline => ({ text: name, mention: mentionRef("person", id, name) })
const page = (id: string, title: string, icon: string): Inline => ({ text: title, mention: mentionRef("page", id, title, `#${id}`, icon) })
const p = (id: string, ...content: ReadonlyArray<Inline>) => makeBlock(id, "paragraph", content)

const specBlocks: ReadonlyArray<Block> = [
	makeBlock("s1", "callout", [text("This spec covers the first release of shared docs. Comments are open until "), text("Friday", ["bold"]), text(".")], { color: "yellow" }),
	makeBlock("s2", "heading1", [text("Problem")]),
	p("s3", text("Teams write a spec in one place and track the work in another, so the two drift apart within a week. People stop trusting the spec, and decisions get made in threads nobody can find.")),
	makeBlock("s4", "heading1", [text("Goals")]),
	makeBlock("s5", "bulleted", [text("One page holds the "), text("why", ["italic"]), text(", the plan and the live task list.")]),
	makeBlock("s6", "bulleted", [text("Comments sit on the sentence they're about, and resolve when the text changes.")]),
	makeBlock("s7", "bulleted", [text("Everything works from the keyboard: "), text("/", ["code"]), text(" to insert, "), text("Esc", ["code"]), text(" to select blocks.")]),
	makeBlock("s9", "database", [], { embed: { kind: "database", id: "tasks", title: "Launch tasks" } }),
	makeBlock("s10", "heading1", [text("Open questions")]),
	makeBlock("s11", "todo", [text("Do private pages show up in search for admins? "), person("ana", "Ana Ruiz"), text(" to confirm.")], { checked: false }),
	makeBlock("s12", "todo", [text("Pick the default cover set, see "), page("p-type", "Type scale", "🎨"), text(".")], { checked: true }),
	makeBlock("s13", "toggle", [text("Out of scope for this release")]),
	makeBlock("s14", "bulleted", [text("Offline editing")], { indent: 1 }),
	makeBlock("s15", "bulleted", [text("Page history older than 30 days")], { indent: 1 }),
	makeBlock("s16", "quote", [text("Write it down once, and keep it true.")]),
	p("s17", text("Research lives in "), page("p-research", "Research notes", "🧪"), text(". Questions go to "), person("theo", "Theo Robinson"), text(".")),
]

const notes = (id: string, line: string): ReadonlyArray<Block> => [p(`${id}-1`, text(line))]

export const pagesSeed: ReadonlyArray<Page> = [
	{ id: "p-product", title: "Product", icon: "📘", section: "workspace", blocks: notes("product", "Everything the product team is working on.") },
	{ id: "p-spec", title: "Shared docs spec", icon: "📝", parent: "p-product", cover: "gradient:dusk", blocks: specBlocks,
		record: { id: "p-spec", title: "Shared docs spec", values: { status: "review", owner: "maya", target: "2027-01-14", team: ["editor", "platform"] } } },
	{ id: "p-roadmap", title: "Roadmap 2027", icon: "🧭", parent: "p-product", blocks: notes("roadmap", "Themes for the year, by quarter.") },
	{ id: "p-research", title: "Research notes", icon: "🧪", parent: "p-product", blocks: notes("research", "Interviews and what we learned.") },
	{ id: "p-fieldwork", title: "Interview: Fieldwork", icon: "🎙️", parent: "p-research", blocks: notes("fieldwork", "Specs go stale within a week of kickoff.") },
	{ id: "p-pollen", title: "Interview: Pollen", icon: "🎙️", parent: "p-research", blocks: notes("pollen", "They keep decisions in a pinned thread.") },
	{ id: "p-eng", title: "Engineering", icon: "🛠️", section: "workspace", blocks: notes("eng", "How we build and ship.") },
	{ id: "p-oncall", title: "On-call handbook", icon: "🚨", parent: "p-eng", blocks: notes("oncall", "What to do when the pager goes off.") },
	{ id: "p-release", title: "Release checklist", icon: "✅", parent: "p-eng", blocks: notes("release", "Steps before every release.") },
	{ id: "p-design", title: "Design", icon: "🎨", section: "workspace", blocks: notes("design", "The system and the work in progress.") },
	{ id: "p-type", title: "Type scale", icon: "🔤", parent: "p-design", blocks: notes("type", "Sizes, weights and line heights.") },
	{ id: "p-weekly", title: "Weekly notes", icon: "🌱", section: "private", blocks: notes("weekly", "What I did, what's next.") },
	{ id: "p-reading", title: "Reading list", icon: "📌", section: "private", blocks: notes("reading", "Things to read this month.") },
]

export const trashSeed: ReadonlyArray<{ readonly page: Page; readonly deletedAt: string }> = [
	{ page: { id: "p-pricing-old", title: "Pricing draft (old)", icon: "🏷️", section: "workspace", blocks: notes("pricing", "Superseded by the 2027 plan.") }, deletedAt: "2026-11-27T16:20:00.000Z" },
]

export const favoritesSeed: ReadonlyArray<string> = ["p-spec", "p-roadmap"]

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
export const taskColumns: ReadonlyArray<TableColumn> = [{ key: "status", width: 130 }, { key: "owner", width: 150 }, { key: "due", width: 110 }]

export const tasksSeed: ReadonlyArray<Item> = [
	["Block handles and drag to reorder", "done", "theo", "2026-12-04"],
	["Page tree with favorites and private pages", "doing", "maya", "2026-12-09"],
	["Comments anchored to text", "doing", "ana", "2026-12-11"],
	["Inline databases in pages", "todo", "iris", "2026-12-16"],
	["Sharing and the trash", "todo", "maya", "2026-12-18"],
].map(([title, status, owner, due], i) => ({ id: `task-${i + 1}`, title: title!, values: { status: status!, owner: owner!, due: due! } }))

export const taskViews: ReadonlyArray<DatabaseView> = [
	{ id: "all", label: "All tasks", layout: "table" },
	{ id: "mine", label: "My tasks", layout: "list" },
]

export const threadsSeed: ReadonlyArray<CommentThread> = [
	{ id: "c-drift", quote: "drift apart within a week", comments: [
		{ id: "c1", actor: people[1]!, at: "2026-11-30T10:12:00.000Z", body: "Do we have a number for this? The Fieldwork interview said a week, Pollen said two." },
		{ id: "c2", actor: me, at: "2026-11-30T11:40:00.000Z", body: "Fair. I'll soften it to \"within weeks\" unless we find data.", mine: true },
	] },
	{ id: "c-resolve", quote: "resolve when the text changes", comments: [
		{ id: "c3", actor: people[2]!, at: "2026-11-30T12:05:00.000Z", body: "Resolve automatically, or mark them outdated and let the author decide?" },
	] },
]

export const anchorsSeed: ReadonlyArray<EditorComment> = [
	{ id: "c-drift", range: { anchor: { block: "s3", offset: 74 }, focus: { block: "s3", offset: 99 } }, count: 2 },
	{ id: "c-resolve", range: { anchor: { block: "s6", offset: 48 }, focus: { block: "s6", offset: 77 } }, count: 1 },
]

export const mentionOptions = (pages: ReadonlyArray<Page>): ReadonlyArray<MentionOption> => [
	...people.map((a) => ({ kind: a.kind === "agent" ? "agent" : "person", id: a.id, label: a.name })),
	...pages.map((pg) => ({ kind: "page", id: pg.id, label: pg.title || "Untitled", href: `#${pg.id}`, ...(pg.icon === undefined ? {} : { icon: pg.icon }), detail: "Page" })),
]

export const roles: ReadonlyArray<RoleOption> = [
	{ value: "view", label: "Can view" },
	{ value: "comment", label: "Can comment" },
	{ value: "edit", label: "Can edit" },
	{ value: "full", label: "Full access", description: "Edit, share and delete" },
]
export const shareSeed: ReadonlyArray<ShareEntry> = [
	{ id: "maya", name: "Maya Chen", detail: "maya@fieldnotes.example", kind: "person", role: "full", you: true, lockedReason: "Owner" },
	{ id: "ana", name: "Ana Ruiz", detail: "ana@fieldnotes.example", kind: "person", role: "edit" },
	{ id: "product", name: "Product team", detail: "8 members", kind: "group", role: "comment", source: "From Product" },
]
