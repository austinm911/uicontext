import { Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Queue, Schema, Stream } from "effect"
import { Button } from "../../Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../Dialog.ts"
import { accepted, Outcome, refused } from "../../domain/Outcome.ts"
import { Item, SavedView, type Value, View } from "../../domain/Record.ts"
import { FormField, Input } from "../../FormControls.ts"
import { Kbd } from "../../Kbd.ts"
import { sx } from "../../Sx.ts"
import { Toaster } from "../../Toast.ts"
import { color, font, motion, space } from "../../tokens.stylex.ts"
import { Board } from "../../kit/Board.ts"
import { Detail } from "../../kit/Detail.ts"
import { filterItems, ViewToolbar } from "../../kit/Filter.ts"
import { List } from "../../kit/List.ts"
import { Edit, TITLE } from "../../kit/Property.ts"
import { collectionKeymap, KeymapLegend } from "../../kit/RecordKeys.ts"
import { initialIssues, issueNotes, issueProperties, issueShortcuts, issueViews } from "./IssueTracker.data.ts"
import { StarterIcon, StarterLink, StarterShell, starter } from "./StarterShell.ts"

// An issue tracker: saved views over a list and a board, keyboard triage (j/k to move, x to select,
// Space to peek, s/p/a/l to change status, priority, assignee and label on the focused or selected
// issues), a create dialog and an issue page. The app owns every write and refuses one rule: an issue
// can't be Done without an estimate, which puts the old status back and posts a toast.

const Message = UiSchema.TaggedEnum({
	RequestedView: { view: View },
	SelectedView: { view: Schema.String },
	RequestedSaveView: { view: Schema.NullOr(Schema.String), label: Schema.String, config: View, request: Schema.optional(Schema.String) },
	RequestedDeleteView: { view: Schema.String },
	SearchedIssues: { query: Schema.String },
	RequestedEdit: Edit.fields,
	RequestedOpen: { item: Schema.String },
	RequestedCreate: { group: Schema.optional(Schema.String) },
	ClosedDialog: {},
	DraftedTitle: { title: Schema.String },
	SubmittedIssue: {},
	Resized: { compact: Schema.Boolean },
})

const ObserveLayout = Mount.makeStream("IssueTracker/ObserveLayout", {}, (node: HTMLElement) =>
	Stream.callback<typeof Message.Type>((queue) => Effect.acquireRelease(Effect.sync(() => {
		let compact = false
		const observer = new ResizeObserver(([entry]) => {
			const next = (entry?.contentRect.width ?? node.clientWidth) < 535
			if (next === compact) return
			compact = next
			Queue.offerUnsafe(queue, Message.Resized({ compact }))
		})
		observer.observe(node)
		return observer
	}), (observer) => Effect.sync(() => observer.disconnect()))),
)

const styles = stylex.create({
	search: { width: "13rem", maxWidth: "38vw" },
	bar: { paddingInline: space.xl, paddingTop: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	stage: { position: "relative", display: "flex", flexDirection: "column", minWidth: 0, height: 600, overflow: "hidden" },
	footer: { borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line, color: color.muted, fontSize: font.sm },
	summary: {
		display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.md, minHeight: 40, paddingInline: space.xl, cursor: "pointer",
		listStyle: "none", userSelect: "none", color: { default: color.muted, ":hover": color.fg },
		transitionProperty: "color", transitionDuration: motion.fast, transitionTimingFunction: motion.ease,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2,
	},
	hints: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.md, marginInlineStart: "auto", color: color.faint, fontSize: font.xs },
	hint: { display: "inline-flex", alignItems: "center", gap: space.xs },
	legend: { paddingInline: space.xl, paddingBottom: space.lg, paddingTop: space.xs, maxWidth: 560 },
	detail: { padding: space.xl, paddingBottom: 0 },
	notes: { margin: 0, color: color.fg, fontSize: font.base, lineHeight: 1.6 },
	empty: { margin: 0, color: color.muted, fontSize: font.base },
})

const listColumns = [
	{ key: "priority", at: "start", compact: true },
	{ key: "status", at: "start", compact: true },
	{ key: "label" },
	{ key: "estimate" },
	{ key: "due" },
	{ key: "assignee", compact: true },
] as const
const compactHidden: ReadonlyArray<string> = ["priority", "label", "estimate", "due"]
const card = [{ key: "priority", compact: true }, { key: "label" }, { key: "estimate" }, { key: "due" }, { key: "assignee", at: "corner" }] as const

/** Why the app won't take this edit, or null when it will. */
const refusal = (issues: ReadonlyArray<Item>, item: string, key: string, value: Value): string | null => {
	const issue = issues.find((i) => i.id === item)
	if (issue !== undefined && key === "status" && value === "done" && typeof issue.values["estimate"] !== "number") {
		return `Estimate ${issue.prefix ?? issue.title} before marking it Done.`
	}
	return null
}

/** Mount in a route. The update handlers are the seam for your issue queries and commands. */
export const IssueTracker = Html.component({
	name: "IssueTracker",
	model: Schema.Struct({
		issues: Schema.Array(Item),
		views: Schema.Array(SavedView),
		active: Schema.NullOr(Schema.String),
		view: View,
		query: Schema.String,
		outcomes: Schema.Array(Outcome),
		next: Schema.Number,
		opened: Schema.NullOr(Schema.String),
		/** the create dialog: the group it was asked from, or null when closed */
		creating: Schema.NullOr(Schema.Struct({ group: Schema.optional(Schema.String) })),
		draft: Schema.String,
		compact: Schema.Boolean,
	}),
	message: Message,
	restore: false,
}).make({
	init: () => ({
		issues: initialIssues, views: issueViews, active: issueViews[0]!.id, view: issueViews[0]!.view, query: "", outcomes: [],
		next: 43, opened: null, creating: null, draft: "", compact: false,
	}),
	update: {
		RequestedView: ($, { view }) => $.evolve({ view }),
		SelectedView: ($, { view }) => {
			const saved = $.model.views.find((v) => v.id === view)
			return saved === undefined ? $.model : $.evolve({ active: saved.id, view: saved.view })
		},
		RequestedSaveView: ($, { view, label, config }) => {
			if (view !== null) return $.evolve({ views: (all) => all.map((v) => (v.id === view ? { ...v, view: config } : v)) })
			const id = `view-${$.model.views.length + 1}`
			return $.evolve({ views: (all) => [...all, { id, label, view: config }], active: id })
		},
		RequestedDeleteView: ($, { view }) => {
			const rest = $.model.views.filter((v) => v.id !== view)
			const showing = $.model.active === view
			return $.evolve({
				views: rest,
				active: showing ? (rest[0]?.id ?? null) : $.model.active,
				view: showing && rest[0] !== undefined ? rest[0].view : $.model.view,
			})
		},
		SearchedIssues: ($, { query }) => $.evolve({ query }),
		Resized: ($, { compact }) => $.evolve({ compact }),
		RequestedEdit: ($, { request, item, key, value }) => {
			const reason = refusal($.model.issues, item, key, value)
			if (reason !== null) return $.evolve({ outcomes: (o) => [...o.slice(-40), refused(request, reason)] })
			return $.evolve({
				issues: (issues) => issues.map((issue) => {
					if (issue.id !== item) return issue
					return key === TITLE ? { ...issue, title: String(value ?? "") } : { ...issue, values: { ...issue.values, [key]: value } }
				}),
				outcomes: (o) => [...o.slice(-40), accepted(request)],
			})
		},
		RequestedOpen: ($, { item }) => $.evolve({ opened: item }),
		RequestedCreate: ($, { group }) => $.evolve({ creating: group === undefined ? {} : { group }, draft: "" }),
		ClosedDialog: ($) => $.evolve({ opened: null, creating: null }),
		DraftedTitle: ($, { title }) => $.evolve({ draft: title }),
		SubmittedIssue: ($) => {
			const { draft, next, creating, view } = $.model
			const title = draft.trim()
			if (creating === null || title === "") return $.model
			const grouped = creating.group !== undefined && view.groupBy !== null ? { [view.groupBy]: creating.group || null } : {}
			const item: Item = { id: String(next), prefix: `ENG-${next}`, title, values: { status: "planned", priority: "normal", assignee: null, ...grouped } }
			return $.evolve({ issues: (issues) => [item, ...issues], next: next + 1, creating: null, query: "" })
		},
	},
	view: (h, model) => {
		const { issues, views, view, query, outcomes, opened, creating, draft, compact } = model
		const fields = issueProperties
		const selected = issues.find(({ id }) => id === opened)
		const needle = query.trim().toLowerCase()
		const records = needle === "" ? issues : issues.filter((item) => `${item.prefix} ${item.title}`.toLowerCase().includes(needle))
		const shown = filterItems(records, view.filter, fields).length
		const label = views.find((v) => v.id === model.active)?.label ?? "Issues"
		const common = {
			RequestedEdit: (e: Edit) => Message.RequestedEdit(e),
			RequestedOpen: ({ item }: { readonly item: string }) => Message.RequestedOpen({ item }),
			RequestedCreate: ({ group }: { readonly group?: string | undefined }) => Message.RequestedCreate(group === undefined ? {} : { group }),
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedView: ({ view }: { readonly view: View }) => Message.RequestedView({ view }),
			Selected: () => undefined,
		}
		const key = `${model.active ?? "unsaved"}:${view.layout}`
		const shownView = compact ? { ...view, hidden: [...view.hidden, ...compactHidden] } : view
		return h.div.onMount(ObserveLayout()).children(Toaster(h, { children: [StarterShell(h, {
			name: "Northstar", breadcrumb: "Engineering", current: label, tone: "ink", navLabel: "Views",
			nav: views.map((saved) => StarterLink(h, {
				id: saved.id, label: saved.label, icon: saved.view.layout === "board" ? "board" : saved.id === "mine" ? "person" : "issues",
				active: saved.id === model.active, select: Message.SelectedView({ view: saved.id }),
				count: filterItems(issues, saved.view.filter, fields).length,
			})),
			actions: [
				h.div.attrs(sx(styles.search)).children(Input(h, { style: starter.control }).attrs({ type: "search", "aria-label": "Search issues", placeholder: "Search issues…" })
					.value(query).on("input", ({ value }) => Message.SearchedIssues({ query: value }))),
				Button(h, { tone: "primary", size: "sm" }).on("click", Message.RequestedCreate({})).children(StarterIcon(h, "plus"), "New issue"),
			],
			children: [
				h.div.attrs(sx(styles.bar)).children(ViewToolbar(h, {
					props: { label: "Issues", fields, view, views, active: model.active, layouts: ["list", "board"], count: { shown, total: issues.length }, locale: "en-US" },
					onEmit: {
						RequestedView: ({ view }) => Message.RequestedView({ view }),
						SelectedView: ({ view }) => Message.SelectedView({ view }),
						RequestedSaveView: (e) => Message.RequestedSaveView(e),
						RequestedDeleteView: ({ view }) => Message.RequestedDeleteView({ view }),
						RequestedEditField: () => undefined,
					},
				})),
				h.div.attrs(sx(styles.stage)).children(view.layout === "board"
					? Board(h, { key, props: { label: "Issues", records, fields, view: shownView, shortcuts: issueShortcuts, outcomes, card, create: "New issue", locale: "en-US" },
						onEmit: common })
					: List(h, { key, props: { label: "Issues", records, fields, view: shownView, shortcuts: issueShortcuts, outcomes, columns: listColumns,
						create: "New issue", rowHeight: 40, locale: "en-US",
						empty: { title: "No issues match this view", hint: "Change the filter or clear the search.", create: "New issue" } },
					onEmit: common })),
				h.details.attrs(sx(styles.footer)).children(
					h.summary.attrs(sx(styles.summary)).children(
						h.span.children("Keyboard shortcuts"),
						!compact && h.span.attrs({ "aria-hidden": "true", ...sx(styles.hints) }).children(
							h.span.attrs(sx(styles.hint)).children(Kbd(h, "j"), Kbd(h, "k"), "move"),
							h.span.attrs(sx(styles.hint)).children(Kbd(h, "x"), "select"),
							h.span.attrs(sx(styles.hint)).children(Kbd(h, "space"), "peek"),
							h.span.attrs(sx(styles.hint)).children(...issueShortcuts.map((s) => Kbd(h, s.key)), "triage"),
						),
					),
					h.div.attrs(sx(styles.legend)).children(KeymapLegend(h, collectionKeymap(issueShortcuts), "Issue keyboard shortcuts")),
				),
				Dialog(h, { open: creating !== null, label: "New issue", size: "sm", onClose: Message.ClosedDialog(), children: [
					h.form.attrs(sx(starter.modal)).on("submit", Message.SubmittedIssue()).children(
						DialogHeader(h, { title: "New issue" }),
						FormField(h, { id: "new-issue-title", label: "Title" }, (attrs) => Input(h).attrs({ ...attrs, required: "", autofocus: "" })
							.value(draft).on("input", ({ value }) => Message.DraftedTitle({ title: value }))),
						DialogFooter(h, [Button(h).on("click", Message.ClosedDialog()).children("Cancel"),
							Button(h, { tone: "primary" }).attr("type", "submit").children("Create issue")]),
					),
				] }),
				Dialog(h, { open: selected !== undefined, label: "Issue details", size: "lg", onClose: Message.ClosedDialog(), children: [
					selected !== undefined && h.div.attrs(sx(styles.detail)).children(Detail(h, { key: selected.id, props: { record: selected, fields, outcomes, titleEditable: true, trail: ["Engineering", selected.prefix ?? "Issue"], locale: "en-US" },
						slots: { body: issueNotes[selected.id] !== undefined
							? h.p.attrs(sx(styles.notes)).children(issueNotes[selected.id])
							: h.p.attrs(sx(styles.empty)).children("No description yet.") },
						onEmit: { RequestedEdit: (e) => Message.RequestedEdit(e), RequestedAction: () => undefined } })),
					DialogFooter(h, [Button(h).on("click", Message.ClosedDialog()).children("Close")]),
				] }),
			],
		})] }))
	},
})
