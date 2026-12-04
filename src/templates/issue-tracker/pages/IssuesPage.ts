import { Command, Component, Mount, Router, Subscription, UiSchema } from "@effect/ui"
import { Html, HtmlKeyboard, HtmlSubscription } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Queue, Schema, Stream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../agent/Agent.ts"
import { Button } from "../../../Button.ts"
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "../../../Dialog.ts"
import { accepted, Outcome, pending, refused } from "../../../domain/Outcome.ts"
import { type Item, type SavedView, Value, View } from "../../../domain/Record.ts"
import { FormField, Input, Textarea } from "../../../FormControls.ts"
import { Kbd } from "../../../Kbd.ts"
import { Menu } from "../../../Menu.ts"
import { Switch } from "../../../Switch.ts"
import { showToast, ToastProvider } from "../../../Toast.ts"
import { Board } from "../../../kit/Board.ts"
import { CommandMenu } from "../../../kit/CommandMenu.ts"
import { filterItems, ViewToolbar } from "../../../kit/Filter.ts"
import { List } from "../../../kit/List.ts"
import { Edit } from "../../../kit/Property.ts"
import { collectionKeymap, KeymapLegend } from "../../../kit/RecordKeys.ts"
import { Empty, Skeleton } from "../../../kit/States.ts"
import { sx } from "../../../Sx.ts"
import { Toaster } from "../../../Toast.ts"
import { color, font, motion, space } from "../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../shared/Frame.ts"
import { commandOf, navigationCommands } from "../commands.ts"
import { IssuesTag, issueFields, issueShortcuts, ViewsTag } from "../domain/Issue.ts"
import { ListIssues } from "../queries/ListIssues.ts"
import { ListViews } from "../queries/ListViews.ts"
import { IssueTrackerRoute } from "../routes.ts"
import { Issues, IssuesLive } from "../services/Issues.ts"

// `/` and `/views/:view`: one saved view of the issues, as a list or a board. Keyboard triage
// (j/k to move, x to select, Space to peek, s/p/a/l to change a field), inline property pickers, a
// view toolbar whose changes can be saved as a new view, and a create dialog. Every write is a
// Command below; the list shows each change at once and settles from the outcome, so a refusal from
// the backend puts the old value back and posts a toast.

export const IssuesPageMessage = UiSchema.TaggedEnum({
	RequestedView: { view: View },
	SelectedView: { view: Schema.String },
	RequestedSaveView: { view: Schema.NullOr(Schema.String), label: Schema.String, config: View, request: Schema.optional(Schema.String) },
	RequestedDeleteView: { view: Schema.String },
	SearchedIssues: { query: Schema.String },
	RequestedEdit: Edit.fields,
	RequestedOpen: { item: Schema.String },
	RequestedCreate: { group: Schema.optional(Schema.String) },
	/** an agent's shortcut to the create dialog's submit */
	RequestedCreateIssue: { title: Schema.String, status: Schema.optional(Schema.String), priority: Schema.optional(Schema.String), assignee: Schema.optional(Schema.String) },
	ClosedDialog: {},
	DraftedTitle: { title: Schema.String },
	DraftedDescription: { text: Schema.String },
	PickedDraftValue: { key: Schema.String, value: Schema.String },
	ToggledCreateMore: { on: Schema.Boolean },
	SubmittedIssue: {},
	/** the new issue's highlight has had its moment */
	FadedFresh: {},
	Resized: { compact: Schema.Boolean },
	SucceededUpdateIssue: { request: Schema.String },
	FailedUpdateIssue: { request: Schema.String, reason: Schema.String },
	SucceededCreateIssue: { id: Schema.String },
	FailedCreateIssue: { reason: Schema.String },
	SucceededSaveView: { id: Schema.String },
	SucceededDeleteView: { id: Schema.String },
	RequestedCommand: { id: Schema.String },
	/** j or k with focus outside the issues: move into them */
	PressedMoveKey: {},
})
type IssuesPageMessage = typeof IssuesPageMessage.Type

export class UpdateIssue extends Command.Service<UpdateIssue>()("issue-tracker/UpdateIssue", {
	args: { request: Schema.String, id: Schema.String, key: Schema.String, value: Value },
	success: IssuesPageMessage,
	mode: "queue",
	invalidates: () => [IssuesTag],
}) {
	static readonly layer = this.toLayer(Issues.useSync((issues) => ({ request, id, key, value }) =>
		issues.update({ id, key, value }).pipe(Effect.match({
			onSuccess: () => IssuesPageMessage.SucceededUpdateIssue({ request }),
			onFailure: (error) => IssuesPageMessage.FailedUpdateIssue({
				request, reason: error._tag === "IssueRefused" ? error.reason : "This issue no longer exists.",
			}),
		}))))
}

export class CreateIssue extends Command.Service<CreateIssue>()("issue-tracker/CreateIssue", {
	args: { title: Schema.String, values: Schema.Record(Schema.String, Value), description: Schema.optional(Schema.String) },
	success: IssuesPageMessage,
	invalidates: () => [IssuesTag],
}) {
	static readonly layer = this.toLayer(Issues.useSync((issues) => (issue) =>
		issues.create(issue).pipe(Effect.match({
			onSuccess: ({ id }) => IssuesPageMessage.SucceededCreateIssue({ id }),
			onFailure: ({ reason }) => IssuesPageMessage.FailedCreateIssue({ reason }),
		}))))
}

export class SaveView extends Command.Service<SaveView>()("issue-tracker/SaveView", {
	args: { id: Schema.NullOr(Schema.String), label: Schema.String, view: View },
	success: IssuesPageMessage,
	invalidates: () => [ViewsTag],
}) {
	static readonly layer = this.toLayer(Issues.useSync((issues) => (draft) =>
		Effect.map(issues.saveView(draft), ({ id }) => IssuesPageMessage.SucceededSaveView({ id }))))
}

export class DeleteView extends Command.Service<DeleteView>()("issue-tracker/DeleteView", {
	args: { id: Schema.String },
	success: IssuesPageMessage,
	invalidates: () => [ViewsTag],
}) {
	static readonly layer = this.toLayer(Issues.useSync((issues) => ({ id }) =>
		Effect.as(issues.deleteView(id), IssuesPageMessage.SucceededDeleteView({ id }))))
}

/** Focuses the issues' current row or card, unless focus is already among them. */
const FocusIssues = Command.make("IssuesPage/FocusIssues", {}, () => Effect.sync(() => {
	const stage = document.querySelector<HTMLElement>("[data-issues-stage]")
	if (stage === null || stage.contains(document.activeElement)) return Component.noop
	stage.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
	return Component.noop
}))

/** Back to the title for the next issue, when "Create more" keeps the dialog open. */
const FocusTitle = Command.make("IssuesPage/FocusTitle", {}, () => Effect.sync(() => {
	document.querySelector<HTMLInputElement>("#new-issue-title")?.focus()
	return Component.noop
}))

/** Where a new issue starts, before the person picks otherwise. */
const newIssueDefaults: Readonly<Record<string, Value>> = { status: "planned", priority: "normal", assignee: null, label: null }
const NONE = ":none"
/** The fields a new issue's chips set, in order. */
const chipFields = ["status", "priority", "assignee", "label"] as const

const ObserveLayout = Mount.makeStream("IssuesPage/ObserveLayout", {}, (node: HTMLElement) =>
	Stream.callback<IssuesPageMessage>((queue) => Effect.acquireRelease(Effect.sync(() => {
		let compact = false
		const observer = new ResizeObserver(([entry]) => {
			const next = (entry?.contentRect.width ?? node.clientWidth) < 535
			if (next === compact) return
			compact = next
			Queue.offerUnsafe(queue, IssuesPageMessage.Resized({ compact }))
		})
		observer.observe(node)
		return observer
	}), (observer) => Effect.sync(() => observer.disconnect()))),
)

const styles = stylex.create({
	search: { width: "13rem", maxWidth: "34vw" },
	bar: { paddingInline: space.xl, paddingTop: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	stage: { position: "relative", display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, overflow: "hidden" },
	loading: { padding: space.xl },
	// a container, so the hints hide on a narrow page from the first paint, before ObserveLayout reports
	footer: { flexShrink: 0, containerType: "inline-size", borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line, color: color.muted, fontSize: font.sm },
	summary: {
		display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.md, minHeight: 40, paddingInline: space.xl, cursor: "pointer",
		listStyle: "none", userSelect: "none", color: { default: color.muted, ":hover": color.fg },
		transitionProperty: "color", transitionDuration: motion.fast, transitionTimingFunction: motion.ease,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2,
	},
	hints: { display: { default: "flex", "@container (max-width: 534.98px)": "none" }, alignItems: "center", flexWrap: "wrap", gap: space.md, marginInlineStart: "auto", color: color.faint, fontSize: font.xs },
	hint: { display: "inline-flex", alignItems: "center", gap: space.xs },
	legend: { paddingInline: space.xl, paddingBottom: space.lg, paddingTop: space.xs, maxWidth: 560 },
	createForm: { display: "grid" },
	createBody: { display: "grid", gap: space.lg },
	createDescription: { resize: "vertical", minBlockSize: 96 },
	chips: { display: "flex", flexWrap: "wrap", gap: space.sm },
	more: { marginInlineEnd: "auto", display: "flex", alignItems: "center" },
	newLabel: { display: { default: "inline", "@container (max-width: 480px)": "none" } },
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

const IssuesPageModel = Schema.Struct({
	/** the view as changed in the toolbar and not saved yet, and the saved view it was changed from */
	config: Schema.NullOr(Schema.Struct({ view: Schema.NullOr(Schema.String), value: View })),
	query: Schema.String,
	outcomes: Schema.Array(Outcome),
	/** the create dialog: the group it was asked from, or null when closed */
	creating: Schema.NullOr(Schema.Struct({ group: Schema.optional(Schema.String) })),
	draft: Schema.String,
	/** the new issue's description, its fields, and whether the dialog stays for the next one */
	draftDescription: Schema.String,
	draftValues: Schema.Record(Schema.String, Value),
	createMore: Schema.Boolean,
	createError: Schema.NullOr(Schema.String),
	/** the issue just created, highlighted for a moment */
	fresh: Schema.NullOr(Schema.String),
	compact: Schema.Boolean,
})
type IssuesPageModel = typeof IssuesPageModel.Type
const IssuesPageProps = Schema.Struct({ view: Schema.NullOr(Schema.String) })
type IssuesPageProps = typeof IssuesPageProps.Type

/** The unsaved change to the view on screen, if there is one. */
const draftOf = (model: IssuesPageModel, props: IssuesPageProps) => (model.config !== null && model.config.view === props.view ? model.config.value : undefined)

/** The saved view the route names: the first one at `/`. */
const savedView = (views: ReadonlyArray<SavedView>, id: string | null) => (id === null ? views[0] : views.find((v) => v.id === id))
const routeOf = (views: ReadonlyArray<SavedView>, id: string) =>
	id === views[0]?.id ? IssueTrackerRoute.Issues() : IssueTrackerRoute.View({ params: { view: id } })

const IssuesAgent = Agent.contract({
	component: "IssuesPage",
	message: IssuesPageMessage,
	id: () => "issue-tracker-issues",
	label: (_model: IssuesPageModel, props: IssuesPageProps) => `Issues${props.view === null ? "" : ` (${props.view} view)`}`,
	snapshot: {
		schema: Schema.Struct({ view: Schema.NullOr(Schema.String), search: Schema.String, creating: Schema.Boolean }),
		from: (model, props) => ({ view: props.view, search: model.query, creating: model.creating !== null }),
	},
	actions: {
		RequestedCreateIssue: { description: "Create an issue with a title and, optionally, a status, priority and assignee" },
		RequestedEdit: { description: "Change one field of one issue: status, priority, label, assignee, estimate, due or title" },
		SearchedIssues: { description: "Search the issues by title or id" },
		SelectedView: { description: "Show a saved view by its id" },
	},
})

const pick = (values: Readonly<Record<string, string | undefined>>) =>
	Object.fromEntries(Object.entries(values).filter((entry): entry is [string, string] => entry[1] !== undefined))

export const IssuesPageNoDeps = Html.component({
	name: "IssuesPage",
	props: IssuesPageProps,
	model: IssuesPageModel,
	message: IssuesPageMessage,
	queries: {
		issues: { query: ListIssues, args: () => ({}) },
		views: { query: ListViews, args: () => ({}) },
	},
	restore: (model) => ({ ...model, creating: null, outcomes: [], createError: null, fresh: null }),
	reads: { toast: { owner: ToastProvider, optional: true } },
}).make({
	init: () => ({ config: null, query: "", outcomes: [], creating: null, draft: "", draftDescription: "", draftValues: {}, createMore: false, createError: null, fresh: null, compact: false }),
	subscriptions: ($) => [
		IssuesAgent($),
		// c starts an issue, as in the command menu; never while typing or with a dialog open
		HtmlSubscription.shortcuts([
			{ key: "c", message: IssuesPageMessage.RequestedCreate({}) },
			// j and k work from anywhere on the page, as in the list itself
			{ key: "j", message: IssuesPageMessage.PressedMoveKey() },
			{ key: "k", message: IssuesPageMessage.PressedMoveKey() },
		]),
		$.model.fresh !== null && Subscription.make("IssuesPage/fade", $.model.fresh, () =>
			Stream.fromEffect(Effect.as(Effect.sleep("1600 millis"), IssuesPageMessage.FadedFresh()))),
	],
	update: {
		RequestedView: ($, { view }) => $.evolve({ config: { view: $.props.view, value: view } }),
		SelectedView: ($, { view }) => {
			const views = AsyncResult.getOrElse($.queries.views, () => [])
			return views.some((v) => v.id === view) ? $.run(Router.push(IssueTrackerRoute, routeOf(views, view)).pipe(Command.asNoop)) : $.model
		},
		RequestedSaveView: ($, { view, label, config }) => $.run(SaveView.make({ id: view, label, view: config }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededSaveView: ($, { id }) => {
			const views = AsyncResult.getOrElse($.queries.views, () => [])
			const showing = savedView(views, $.props.view)?.id
			return id === showing ? $.evolve({ config: null }) : $.evolve({ config: null }).run(Router.push(IssueTrackerRoute, routeOf(views, id)).pipe(Command.asNoop))
		},
		RequestedDeleteView: ($, { view }) => $.run(DeleteView.make({ id: view }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededDeleteView: ($, { id }) => (id === $.props.view ? $.run(Router.push(IssueTrackerRoute, IssueTrackerRoute.Issues()).pipe(Command.asNoop)) : $.model),
		SearchedIssues: ($, { query }) => $.evolve({ query }),
		Resized: ($, { compact }) => $.evolve({ compact }),
		RequestedEdit: ($, { request, item, key, value }) =>
			$.evolve({ outcomes: (o) => [...o.slice(-40), pending(request)] })
				.run(UpdateIssue.make({ request, id: item, key, value }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededUpdateIssue: ($, { request }) => $.evolve({ outcomes: (o) => [...o.filter((x) => x.request !== request), accepted(request)] }),
		FailedUpdateIssue: ($, { request, reason }) => $.evolve({ outcomes: (o) => [...o.filter((x) => x.request !== request), refused(request, reason)] }),
		RequestedOpen: ($, { item }) => $.run(Router.push(IssueTrackerRoute, IssueTrackerRoute.Issue({ params: { id: item } })).pipe(Command.asNoop)),
		RequestedCreate: ($, { group }) => {
			// a "+" in a group starts the issue in that group
			const config = draftOf($.model, $.props) ?? savedView(AsyncResult.getOrElse($.queries.views, () => []), $.props.view)?.view
			const grouped = group !== undefined && config?.groupBy != null ? { [config.groupBy]: group || null } : {}
			return $.evolve({ creating: group === undefined ? {} : { group }, draft: "", draftDescription: "", draftValues: { ...newIssueDefaults, ...grouped }, createError: null })
		},
		DraftedDescription: ($, { text }) => $.evolve({ draftDescription: text }),
		PickedDraftValue: ($, { key, value }) => $.evolve({ draftValues: (v) => ({ ...v, [key]: value === NONE ? null : value }) }),
		ToggledCreateMore: ($, { on }) => $.evolve({ createMore: on }),
		FadedFresh: ($) => $.evolve({ fresh: null }),
		RequestedCreateIssue: ($, { title, ...values }) =>
			$.run(CreateIssue.make({ title, values: pick(values) }).pipe(Command.afterRefetch("3 seconds"))),
		ClosedDialog: ($) => $.evolve({ creating: null }),
		DraftedTitle: ($, { title }) => $.evolve({ draft: title, createError: null }),
		SubmittedIssue: ($) => {
			const { draft, creating, draftValues, draftDescription } = $.model
			if (creating === null) return $.model
			if (draft.trim() === "") return $.evolve({ createError: "Give the issue a title." })
			return $.run(CreateIssue.make({ title: draft, values: draftValues, description: draftDescription }).pipe(Command.afterRefetch("3 seconds")))
		},
		SucceededCreateIssue: ($, { id }) => {
			const posted = $.send(ToastProvider, showToast({ id: `created:${id}`, title: `Created ENG-${id}`, variant: "success" }))
			return $.model.createMore
				? posted.evolve({ draft: "", draftDescription: "", query: "", fresh: id }).run(FocusTitle.make())
				: posted.evolve({ creating: null, draft: "", draftDescription: "", query: "", fresh: id })
		},
		FailedCreateIssue: ($, { reason }) => $.evolve({ createError: reason }),
		PressedMoveKey: ($) => $.run(FocusIssues.make()),
		RequestedCommand: ($, { id }) => {
			const command = commandOf(id)
			const views = AsyncResult.getOrElse($.queries.views, () => [])
			switch (command?._tag) {
				case "create": return $.evolve({ creating: {}, draft: "", draftDescription: "", draftValues: newIssueDefaults, createError: null })
				case "view": return views.some((v) => v.id === command.id) ? $.run(Router.push(IssueTrackerRoute, routeOf(views, command.id)).pipe(Command.asNoop)) : $.model
				case "issue": return $.run(Router.push(IssueTrackerRoute, IssueTrackerRoute.Issue({ params: { id: command.id } })).pipe(Command.asNoop))
				default: return $.model
			}
		},
	},
	view: (h, model) => {
		const { query, outcomes, creating, draft, compact } = model
		const issuesResult = h.queries.issues
		const viewsResult = h.queries.views
		const issues: ReadonlyArray<Item> = AsyncResult.getOrElse(issuesResult, () => [])
		const views = AsyncResult.getOrElse(viewsResult, () => [])
		const saved = savedView(views, h.props.view)
		const fields = issueFields
		const label = saved?.label ?? (AsyncResult.isSuccess(viewsResult) ? "View not found" : "Issues")
		const view = draftOf(model, h.props) ?? saved?.view
		const needle = query.trim().toLowerCase()
		// each title links to its page, so a click, a middle click and "copy link" all work
		const linked = issues.map((item) => ({ ...item, href: IssueTrackerRoute.print(IssueTrackerRoute.Issue({ params: { id: item.id } })) }))
		const records = needle === "" ? linked : linked.filter((item) => `${item.prefix} ${item.title}`.toLowerCase().includes(needle))
		const common = {
			RequestedEdit: (e: Edit) => IssuesPageMessage.RequestedEdit(e),
			RequestedOpen: ({ item }: { readonly item: string }) => IssuesPageMessage.RequestedOpen({ item }),
			RequestedCreate: ({ group }: { readonly group?: string | undefined }) => IssuesPageMessage.RequestedCreate(group === undefined ? {} : { group }),
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedView: ({ view }: { readonly view: View }) => IssuesPageMessage.RequestedView({ view }),
			Selected: () => undefined,
		}
		const loading = !AsyncResult.isSuccess(issuesResult) || !AsyncResult.isSuccess(viewsResult)
		const stage = () => {
			if (loading) return h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading issues", shape: "rows", count: 8 }))
			if (view === undefined) {
				return Empty(h, { title: "This view doesn’t exist", hint: "It may have been deleted. Pick another view in the sidebar." })
			}
			const shown = compact ? { ...view, hidden: [...view.hidden, ...compactHidden] } : view
			const key = `${saved?.id ?? "unsaved"}:${view.layout}`
			return view.layout === "board"
				? Board(h, { key, props: { label: "Issues", agentId: `issue-tracker-board:${key}`, records, fields, view: shown, shortcuts: issueShortcuts, outcomes, card, create: "New issue", locale: "en-US" },
					onEmit: common })
				// a narrow list gives its width to titles: no checkboxes (j/k and x still select) and no ids
				: List(h, { key, props: { label: "Issues", agentId: `issue-tracker-list:${key}`, records: compact ? records.map(({ prefix: _, ...item }) => item) : records, fields, selectable: !compact, view: shown, shortcuts: issueShortcuts, outcomes, columns: listColumns, fresh: model.fresh === null ? [] : [model.fresh],
					create: "New issue", rowHeight: 40, locale: "en-US",
					empty: { title: "No issues match this view", hint: "Change the filter or clear the search.", create: "New issue" } },
				onEmit: common })
		}
		return h.div.attrs(sx(frame.page)).onMount(ObserveLayout()).children(Toaster(h, { style: frame.page, children: [h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail: [{ label: "Engineering", href: IssueTrackerRoute.print(IssueTrackerRoute.Issues()) }, { label }],
				actions: [
					h.div.attrs(sx(styles.search)).children(Input(h, { style: frame.control }).attrs({ type: "search", "aria-label": "Search issues", placeholder: "Search issues…" })
						.value(query).on("input", ({ value }) => IssuesPageMessage.SearchedIssues({ query: value }))),
					Button(h, { tone: "primary", size: "sm" }).attrs({ "aria-label": "New issue" }).on("click", IssuesPageMessage.RequestedCreate({}))
						.children(TemplateIcon(h, "plus"), h.span.attrs(sx(styles.newLabel)).children("New issue")),
				],
			}),
			view !== undefined && h.div.attrs(sx(styles.bar)).children(ViewToolbar(h, {
				props: { label: "Issues", agentId: "issue-tracker-view", fields, view, views, active: saved?.id ?? null, layouts: ["list", "board"],
					count: { shown: filterItems(records, view.filter, fields).length, total: issues.length }, locale: "en-US" },
				onEmit: {
					RequestedView: ({ view }) => IssuesPageMessage.RequestedView({ view }),
					SelectedView: ({ view }) => IssuesPageMessage.SelectedView({ view }),
					RequestedSaveView: (e) => IssuesPageMessage.RequestedSaveView(e),
					RequestedDeleteView: ({ view }) => IssuesPageMessage.RequestedDeleteView({ view }),
					// a rename saves the view under its new name, as it was saved
					RequestedRenameView: ({ view: id, label }) => {
						const renamed = views.find((v) => v.id === id)
						return renamed === undefined ? undefined : IssuesPageMessage.RequestedSaveView({ view: id, label, config: renamed.view })
					},
					RequestedShareView: () => undefined,
					RequestedEditField: () => undefined,
				},
			})),
			h.div.attrs({ "data-issues-stage": "", ...sx(styles.stage) }).children(stage()),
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
			CommandMenu(h, {
				key: "commands",
				props: { label: "Commands", agentId: "issue-tracker-commands", placeholder: "Jump to a view or an issue…",
					commands: navigationCommands(issues, views, { create: true }) },
				onEmit: { RequestedCommand: ({ id }) => IssuesPageMessage.RequestedCommand({ id }), Searched: () => undefined, Opened: () => undefined, Closed: () => undefined },
			}),
			Dialog(h, { open: creating !== null, label: "New issue", size: "md", onClose: IssuesPageMessage.ClosedDialog(), children: [
				h.form
					.attrs({ novalidate: "", ...sx(styles.createForm) })
					.on("submit", IssuesPageMessage.SubmittedIssue())
					// Mod+Enter creates from the title, the description or a chip
					.on("keydown", HtmlKeyboard.shortcuts([{ key: "Enter", mod: true, whileTyping: true, message: IssuesPageMessage.SubmittedIssue() }]), { preventDefault: true })
					.children(
						DialogHeader(h, { title: "New issue" }),
						DialogBody(h, [h.div.attrs(sx(styles.createBody)).children(
							FormField(h, { id: "new-issue-title", label: "Title", ...(model.createError === null ? {} : { error: model.createError }) }, (attrs) =>
								Input(h).attrs({ ...attrs, autofocus: "", autocomplete: "off", placeholder: "What needs doing?" })
									.value(draft).on("input", ({ value }) => IssuesPageMessage.DraftedTitle({ title: value }))),
							FormField(h, { id: "new-issue-description", label: "Description", description: "Optional. Markdown works." }, (attrs) =>
								Textarea(h, { style: styles.createDescription }).attrs({ ...attrs, rows: "4" })
									.value(model.draftDescription).on("input", ({ value }) => IssuesPageMessage.DraftedDescription({ text: value }))),
							h.div.attrs({ role: "group", "aria-label": "Fields", ...sx(styles.chips) }).children(chipFields.map((key) => {
								const field = fields.find((f) => f.key === key)!
								const current = model.draftValues[key] ?? null
								const chosen = field.options?.find((o) => o.value === current)?.label ?? field.empty ?? `No ${field.label.toLowerCase()}`
								return Menu(h, {
									key: `chip:${key}`,
									props: {
										label: `${field.label}: ${chosen}`,
										size: "sm",
										entries: [{
											_tag: "Radio", group: key, label: field.label, value: current === null ? NONE : String(current),
											options: [
												...(field.kind === "person" || key === "label" ? [{ value: NONE, label: field.empty ?? `No ${field.label.toLowerCase()}` }] : []),
												...(field.options ?? []).map((o) => ({ value: o.value, label: o.label })),
											],
										}],
									},
									onEmit: {
										Picked: () => undefined,
										Toggled: () => undefined,
										PickedRadio: ({ group, value }) => IssuesPageMessage.PickedDraftValue({ key: group, value }),
									},
								})
							})),
						)]),
						DialogFooter(h, [
							h.div.attrs(sx(styles.more)).children(Switch(h, {
								checked: model.createMore, size: "sm", label: "Create more",
								onToggle: (on) => IssuesPageMessage.ToggledCreateMore({ on }),
							})),
							Button(h).attr("type", "button").on("click", IssuesPageMessage.ClosedDialog()).children("Cancel"),
							Button(h, { tone: "primary" }).attrs({ type: "submit", "aria-keyshortcuts": "Meta+Enter Control+Enter" })
								.children("Create issue", Kbd(h, "mod+enter", { size: "sm", tone: "inherit" })),
						]),
					),
			] }),
		)] }))
	},
})

/** The page with its queries and Commands, over the root's `Issues`. */
export const IssuesPage = IssuesPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(ListIssues.layer, ListViews.layer, UpdateIssue.layer, CreateIssue.layer, SaveView.layer, DeleteView.layer).pipe(Layer.provide(IssuesLive)),
))
