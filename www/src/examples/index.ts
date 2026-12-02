import { Component } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"

// The examples each docs page renders and shows the source of. Each example is one file in this
// folder: the preview imports the file, and the Code tab shows the same file's text (sources.ts), so
// what you see is what you copy. A view function is wrapped in a component here; a component file is
// rendered as it is.

export interface ExampleVariant {
	/** the example file's name without `.ts`, and the key of its preview and source */
	readonly id: string
	readonly label: string
	/** other files the example imports, shown as tabs beside it */
	readonly with?: ReadonlyArray<string>
}

/** Wraps a stateless example view in a component, so every example renders the same way. */
const fromView = (name: string, view: <M>(h: Html.H<M>) => View.Content<M>) =>
	Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}),
		update: ($) => $.model,
		view: (h) => view(h),
	})

export const previews = {
	button: Component.lazy("ButtonDemo", () => import("./button.ts").then((m) => fromView("ButtonDemo", m.ButtonDemo))),
	"button-sizes": Component.lazy("ButtonSizes", () => import("./button-sizes.ts").then((m) => fromView("ButtonSizes", m.ButtonSizes))),
	"form-controls": Component.lazy("NewProjectForm", () => import("./form-controls.ts").then((m) => m.NewProjectForm)),
	dialog: Component.lazy("ArchiveDialog", () => import("./dialog.ts").then((m) => m.ArchiveDialog)),
	tabs: Component.lazy("ProjectTabs", () => import("./tabs.ts").then((m) => m.ProjectTabs)),
	thread: Component.lazy("IssueThread", () => import("./thread.ts").then((m) => m.IssueThread)),
	"thread-approval": Component.lazy("ThreadWithApproval", () => import("./thread-approval.ts").then((m) => m.ThreadWithApproval)),
	composer: Component.lazy("AskAgent", () => import("./composer.ts").then((m) => m.AskAgent)),
	approval: Component.lazy("RefundApproval", () => import("./approval.ts").then((m) => m.RefundApproval)),
	table: Component.lazy("IssueGrid", () => import("./table.ts").then((m) => m.IssueGrid)),
	"table-crm": Component.lazy("CompanyGrid", () => import("./table-crm.ts").then((m) => m.CompanyGrid)),
	board: Component.lazy("IssueBoard", () => import("./board.ts").then((m) => m.IssueBoard)),
	list: Component.lazy("IssueList", () => import("./list.ts").then((m) => m.IssueList)),
	detail: Component.lazy("IssueDetail", () => import("./detail.ts").then((m) => m.IssueDetail)),
	"view-toolbar": Component.lazy("IssueViews", () => import("./view-toolbar.ts").then((m) => m.IssueViews)),
	"field-editor": Component.lazy("IssueFields", () => import("./field-editor.ts").then((m) => m.IssueFields)),
	"form-view": Component.lazy("BugReportForm", () => import("./form-view.ts").then((m) => m.BugReportForm)),
	peek: Component.lazy("PeekIssues", () => import("./peek.ts").then((m) => m.PeekIssues)),
	"command-menu": Component.lazy("IssueCommands", () => import("./command-menu.ts").then((m) => m.IssueCommands)),
	runs: Component.lazy("AutomationRuns", () => import("./runs.ts").then((m) => m.AutomationRuns)),
	"runs-detail": Component.lazy("FailedRun", () => import("./runs-detail.ts").then((m) => m.FailedRun)),
	blocks: Component.lazy("ReleaseNotes", () => import("./blocks.ts").then((m) => fromView("ReleaseNotes", m.ReleaseNotes))),
	"spec-page": Component.lazy("SpecPage", () => import("./spec-page.ts").then((m) => m.SpecPage)),
	"page-tree": Component.lazy("WorkspacePages", () => import("./page-tree.ts").then((m) => m.WorkspacePages)),
	breadcrumbs: Component.lazy("DeepTrail", () => import("./breadcrumbs.ts").then((m) => m.DeepTrail)),
	"page-title": Component.lazy("NewPage", () => import("./page-title.ts").then((m) => m.NewPage)),
	channel: Component.lazy("TeamChannel", () => import("./channel.ts").then((m) => m.TeamChannel)),
	"thread-pane": Component.lazy("TriageThread", () => import("./thread-pane.ts").then((m) => m.TriageThread)),
	reactions: Component.lazy("ShipReactions", () => import("./reactions.ts").then((m) => m.ShipReactions)),
	"assistant-panel": Component.lazy("WorkflowAssistant", () => import("./assistant-panel.ts").then((m) => m.WorkflowAssistant)),
}
export type ExampleId = keyof typeof previews

const records = ["data"] as const
const team = ["team-data"] as const

/** Each converted catalog item's examples, in the order its variant tabs show them. */
export const examples: Readonly<Record<string, ReadonlyArray<ExampleVariant & { readonly id: ExampleId }>>> = {
	button: [
		{ id: "button", label: "Variants" },
		{ id: "button-sizes", label: "Sizes and states" },
	],
	"form-controls": [{ id: "form-controls", label: "Form" }],
	dialog: [{ id: "dialog", label: "Confirm" }],
	tabs: [{ id: "tabs", label: "Panels" }],
	thread: [
		{ id: "thread", label: "Replying" },
		{ id: "thread-approval", label: "With an approval" },
	],
	composer: [{ id: "composer", label: "Modes and files" }],
	approval: [
		{ id: "approval", label: "Card" },
		{ id: "thread-approval", label: "In a thread" },
	],
	table: [
		{ id: "table", label: "Issues", with: records },
		{ id: "table-crm", label: "CRM base" },
	],
	board: [{ id: "board", label: "By status", with: records }],
	list: [{ id: "list", label: "Grouped", with: records }],
	detail: [{ id: "detail", label: "Issue", with: records }],
	filter: [{ id: "view-toolbar", label: "Saved views", with: records }],
	"field-editor": [{ id: "field-editor", label: "Issue fields", with: records }],
	"form-view": [{ id: "form-view", label: "Report a bug", with: records }],
	peek: [{ id: "peek", label: "Backlog", with: records }],
	"command-menu": [{ id: "command-menu", label: "Issue commands" }],
	runs: [
		{ id: "runs", label: "History" },
		{ id: "runs-detail", label: "Run detail" },
	],
	editor: [{ id: "spec-page", label: "A spec page" }],
	blocks: [{ id: "blocks", label: "A published page" }],
	"page-tree": [{ id: "page-tree", label: "With breadcrumbs" }],
	breadcrumbs: [
		{ id: "breadcrumbs", label: "A deep page" },
		{ id: "page-tree", label: "Following the tree" },
	],
	"page-title": [
		{ id: "page-title", label: "Icon and cover" },
		{ id: "spec-page", label: "With properties" },
	],
	"inline-database": [{ id: "spec-page", label: "In a page" }],
	channel: [{ id: "channel", label: "Team channel", with: team }],
	"thread-pane": [{ id: "thread-pane", label: "Beside a channel", with: team }],
	reactions: [{ id: "reactions", label: "Chips and picker" }],
}

export const examplesOf = (slug: string) => (Object.hasOwn(examples, slug) ? examples[slug] : undefined)

/** Loads an item's example previews, so a page hydrates them instead of their fallback. */
export const preloadExamples = (slug: string): Promise<void> =>
	Promise.all((examplesOf(slug) ?? []).map(({ id }) => previews[id].preload())).then(() => undefined)
