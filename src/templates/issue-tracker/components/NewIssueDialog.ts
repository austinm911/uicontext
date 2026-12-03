import { Command, Component, UiSchema } from "@effect/ui"
import { Html, HtmlKeyboard } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Button } from "../../../Button.ts"
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "../../../Dialog.ts"
import { type Property, Value } from "../../../domain/Record.ts"
import { FormField, Input, Textarea } from "../../../FormControls.ts"
import { Kbd } from "../../../Kbd.ts"
import { Menu, type MenuEntry } from "../../../Menu.ts"
import { sx } from "../../../Sx.ts"
import { Switch } from "../../../Switch.ts"
import { showToast, ToastProvider } from "../../../Toast.ts"
import { space } from "../../../tokens.stylex.ts"
import { issueFieldsFor, IssuesTag } from "../domain/Issue.ts"
import type { Workspace } from "../domain/Workspace.ts"
import { GetWorkspace } from "../queries/GetWorkspace.ts"
import { ListIssues } from "../queries/ListIssues.ts"
import { Issues, IssuesLive } from "../services/Issues.ts"

// The new-issue dialog: a title, a description in Markdown, and a chip per property (team, status,
// priority, assignee, estimate, cycle, project, labels). Mod+Enter creates from anywhere in it;
// "Create more" keeps it open for the next one. The success waits for the issue list to refetch, so
// "Created" never shows before the list has the issue. It mounts fresh each time it opens, starting from
// the values it's given (the group a + was in, the cycle or project on screen).

export const NewIssueDialogMessage = UiSchema.TaggedEnum({
	UpdatedTitle: { title: Schema.String },
	UpdatedDescription: { text: Schema.String },
	PickedChipValue: { key: Schema.String, value: Schema.String },
	ToggledLabel: { value: Schema.String, checked: Schema.Boolean },
	ToggledCreateMore: { on: Schema.Boolean },
	SubmittedIssue: {},
	SucceededCreateDraftIssue: { id: Schema.String },
	FailedCreateDraftIssue: { reason: Schema.String },
	ClickedCancel: {},
})
type NewIssueDialogMessage = typeof NewIssueDialogMessage.Type

export const NewIssueDialogEvents = UiSchema.TaggedEnum({
	/** an issue was created; `more` when the dialog stays open for the next */
	Created: { id: Schema.String, more: Schema.Boolean },
	RequestedClose: {},
})

export class CreateDraftIssue extends Command.Service<CreateDraftIssue>()("issue-tracker/CreateDraftIssue", {
	args: { title: Schema.String, values: Schema.Record(Schema.String, Value), description: Schema.optional(Schema.String) },
	success: NewIssueDialogMessage,
	invalidates: () => [IssuesTag],
}) {
	static readonly layer = this.toLayer(Issues.useSync((issues) => (issue) =>
		issues.create(issue).pipe(Effect.match({
			onSuccess: ({ id }) => NewIssueDialogMessage.SucceededCreateDraftIssue({ id }),
			onFailure: ({ reason }) => NewIssueDialogMessage.FailedCreateDraftIssue({ reason }),
		}))))
}

/** Back to the title for the next issue, when "Create more" keeps the dialog open. */
const FocusTitle = Command.make("NewIssueDialog/FocusTitle", {}, () => Effect.sync(() => {
	document.querySelector<HTMLInputElement>("#new-issue-title")?.focus()
	return Component.noop
}))

const styles = stylex.create({
	form: { display: "grid" },
	body: { display: "grid", gap: space.lg },
	description: { resize: "vertical", minBlockSize: 96 },
	chips: { display: "flex", flexWrap: "wrap", gap: space.sm },
	more: { marginInlineEnd: "auto", display: "flex", alignItems: "center" },
})

const NONE = ":none"
/** The properties the chips set, in order; labels come last, as a checklist. */
const chipFields = ["team", "status", "priority", "assignee", "estimate", "cycle", "project"] as const
const emptyWorkspace: Workspace = { cycles: [], projects: [] }

const NewIssueDialogModel = Schema.Struct({
	title: Schema.String,
	description: Schema.String,
	values: Schema.Record(Schema.String, Value),
	createMore: Schema.Boolean,
	creating: Schema.Boolean,
	error: Schema.NullOr(Schema.String),
})

export const NewIssueDialogNoDeps = Html.component({
	name: "NewIssueDialog",
	props: Schema.Struct({ initialValues: Schema.Record(Schema.String, Value) }),
	model: NewIssueDialogModel,
	message: NewIssueDialogMessage,
	events: NewIssueDialogEvents,
	queries: {
		issues: { query: ListIssues, args: () => ({}) },
		workspace: { query: GetWorkspace, args: () => ({}) },
	},
	reads: { toast: { owner: ToastProvider, optional: true } },
	restore: false,
}).make({
	init: ($) => ({ title: "", description: "", values: $.props.initialValues, createMore: false, creating: false, error: null }),
	update: {
		UpdatedTitle: ($, { title }) => $.evolve({ title, error: null }),
		UpdatedDescription: ($, { text }) => $.evolve({ description: text }),
		PickedChipValue: ($, { key, value }) => $.evolve({ values: (v) => ({ ...v, [key]: value === NONE ? null : value }) }),
		ToggledLabel: ($, { value, checked }) => $.evolve({ values: (v) => {
			const labels = Array.isArray(v["labels"]) ? v["labels"] : []
			return { ...v, labels: checked ? [...labels.filter((l) => l !== value), value] : labels.filter((l) => l !== value) }
		} }),
		ToggledCreateMore: ($, { on }) => $.evolve({ createMore: on }),
		SubmittedIssue: ($) => {
			if ($.model.creating) return $.model
			if ($.model.title.trim() === "") return $.evolve({ error: "Give the issue a title." })
			return $.evolve({ creating: true }).run(CreateDraftIssue.make({ title: $.model.title, values: $.model.values, description: $.model.description }).pipe(Command.afterRefetch("3 seconds")))
		},
		SucceededCreateDraftIssue: ($, { id }) => {
			const posted = $.evolve({ creating: false, title: "", description: "" })
				.send(ToastProvider, showToast({ id: `created:${id}`, title: `Created ${id}`, variant: "success" }))
				.emit(NewIssueDialogEvents.Created({ id, more: $.model.createMore }))
			return $.model.createMore ? posted.run(FocusTitle.make()) : posted
		},
		FailedCreateDraftIssue: ($, { reason }) => $.evolve({ creating: false, error: reason }),
		ClickedCancel: ($) => $.emit(NewIssueDialogEvents.RequestedClose()),
	},
	view: (h, model) => {
		const fields = issueFieldsFor(AsyncResult.getOrElse(h.queries.workspace, () => emptyWorkspace), AsyncResult.getOrElse(h.queries.issues, () => []))
		return Dialog(h, { open: true, label: "New issue", size: "md", onClose: NewIssueDialogMessage.ClickedCancel(), children: [
			h.form
				.attrs({ novalidate: "", "aria-busy": model.creating ? "true" : undefined, ...sx(styles.form) })
				.on("submit", NewIssueDialogMessage.SubmittedIssue())
				.on("keydown", HtmlKeyboard.shortcuts([{ key: "Enter", mod: true, whileTyping: true, message: NewIssueDialogMessage.SubmittedIssue() }]), { preventDefault: true })
				.children(
					DialogHeader(h, { title: "New issue" }),
					DialogBody(h, [h.div.attrs(sx(styles.body)).children(
						FormField(h, { id: "new-issue-title", label: "Title", ...(model.error === null ? {} : { error: model.error }) }, (attrs) =>
							Input(h).attrs({ ...attrs, autofocus: "", autocomplete: "off", placeholder: "Issue title" })
								.value(model.title).on("input", ({ value }) => NewIssueDialogMessage.UpdatedTitle({ title: value }))),
						FormField(h, { id: "new-issue-description", label: "Description", description: "Optional. Markdown works." }, (attrs) =>
							Textarea(h, { style: styles.description }).attrs({ ...attrs, rows: "4", placeholder: "Add a description…" })
								.value(model.description).on("input", ({ value }) => NewIssueDialogMessage.UpdatedDescription({ text: value }))),
						h.div.attrs({ role: "group", "aria-label": "Fields", ...sx(styles.chips) }).children(
							...chipFields.map((key) => Chip(h, fields, key, model.values)),
							LabelsChip(h, fields, model.values),
						),
					)]),
					DialogFooter(h, [
						h.div.attrs(sx(styles.more)).children(Switch(h, {
							checked: model.createMore, size: "sm", label: "Create more",
							onToggle: (on) => NewIssueDialogMessage.ToggledCreateMore({ on }),
						})),
						Button(h).attr("type", "button").on("click", NewIssueDialogMessage.ClickedCancel()).children("Cancel"),
						Button(h, { tone: "primary" }).attrs({ type: "submit", "aria-keyshortcuts": "Meta+Enter Control+Enter" })
							.children("Create issue", Kbd(h, "mod+enter", { size: "sm", tone: "inherit" })),
					]),
				),
		] })
	},
})

/** One property's chip: a menu of its choices, the current one checked. */
const Chip = (h: Html.H<NewIssueDialogMessage>, fields: ReadonlyArray<Property>, key: string, values: Readonly<Record<string, Value>>) => {
	const field = fields.find((f) => f.key === key)
	if (field === undefined) return null
	const current = values[key] ?? null
	const chosen = field.options?.find((o) => o.value === current)?.label ?? field.empty ?? `No ${field.label.toLowerCase()}`
	return Menu(h, {
		key: `chip:${key}`,
		props: {
			label: `${field.label}: ${chosen}`,
			size: "sm",
			entries: [{
				_tag: "Radio", group: key, label: field.label, value: current === null ? NONE : String(current),
				options: [
					...(key === "team" || key === "status" ? [] : [{ value: NONE, label: field.empty ?? `No ${field.label.toLowerCase()}` }]),
					...(field.options ?? []).filter((o) => o.value !== "triage").map((o) => ({ value: o.value, label: o.label })),
				],
			}],
		},
		onEmit: {
			Picked: () => undefined,
			Toggled: () => undefined,
			PickedRadio: ({ group, value }) => NewIssueDialogMessage.PickedChipValue({ key: group, value }),
		},
	})
}

const LabelsChip = (h: Html.H<NewIssueDialogMessage>, fields: ReadonlyArray<Property>, values: Readonly<Record<string, Value>>) => {
	const field = fields.find((f) => f.key === "labels")
	if (field === undefined) return null
	const current = Array.isArray(values["labels"]) ? values["labels"] : []
	const names = (field.options ?? []).filter((o) => current.includes(o.value)).map((o) => o.label)
	const entries: ReadonlyArray<MenuEntry> = (field.options ?? []).map((o) => ({ _tag: "Checkbox", value: o.value, label: o.label, checked: current.includes(o.value) }))
	return Menu(h, {
		key: "chip:labels",
		props: { label: names.length === 0 ? "Labels" : `Labels: ${names.join(", ")}`, size: "sm", entries },
		onEmit: {
			Picked: () => undefined,
			PickedRadio: () => undefined,
			Toggled: ({ value, checked }) => NewIssueDialogMessage.ToggledLabel({ value, checked }),
		},
	})
}

export const NewIssueDialog = NewIssueDialogNoDeps.pipe(Component.provide(
	Layer.mergeAll(ListIssues.layer, GetWorkspace.layer, CreateDraftIssue.layer).pipe(Layer.provide(IssuesLive)),
))
