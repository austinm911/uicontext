import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AssistantMode, AssistantPanel, ProposedChange } from "../AssistantPanel.ts"
import { Button, Toggle } from "../../Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../Dialog.ts"
import { accepted, Outcome, refused } from "../../domain/Outcome.ts"
import { Item, Property, SavedView, type Value, View } from "../../domain/Record.ts"
import { FormField, Input } from "../../FormControls.ts"
import { sx } from "../../Sx.ts"
import { Toaster } from "../../Toast.ts"
import { color, font, radius, space } from "../../tokens.stylex.ts"
import { Board } from "../../kit/Board.ts"
import { Calendar, shiftMonth } from "../../kit/Calendar.ts"
import { Detail } from "../../kit/Detail.ts"
import { FieldEditor } from "../../kit/FieldEditor.ts"
import { filterItems, ViewToolbar } from "../../kit/Filter.ts"
import { FormView } from "../../kit/FormView.ts"
import { List } from "../../kit/List.ts"
import { Edit, TITLE } from "../../kit/Property.ts"
import { Table } from "../../kit/Table.ts"
import { ThreadMessage } from "../../kit/Thread.ts"
import { StarterIcon, StarterLink, StarterShell, sampleNow, starter } from "./StarterShell.ts"
import {
	assistantChanges,
	assistantEdits,
	assistantGreeting,
	companiesSeed,
	crmAssistant,
	crmMe,
	companyFields,
	companyShortcuts,
	companyViews,
	contactFields,
	contactShortcuts,
	contactsSeed,
	contactViews,
} from "./Tables.data.ts"

// A CRM base: companies and their contacts, linked both ways. The View Toolbar on top holds the saved
// views, the layout switcher (table, board, list, calendar, form), Sort, Group, Fields and the filter
// chips; whichever record view the layout names draws the same records, fields and view below it.
// The app owns every write: it applies edits, keeps both sides of the relation in step, recomputes
// the rollups and the formula, and refuses one rule (a company can't be Won without a contract file),
// which puts the old value back and posts a toast.

const Dataset = Schema.Literals(["Companies", "Contacts"])
type Dataset = typeof Dataset.Type
type Data = { readonly Companies: ReadonlyArray<Item>; readonly Contacts: ReadonlyArray<Item> }

const SaveView = { view: Schema.NullOr(Schema.String), label: Schema.String, config: View, request: Schema.optional(Schema.String) }
const Message = UiSchema.TaggedEnum({
	SwitchedDataset: { dataset: Dataset },
	SearchedRecords: { query: Schema.String },
	RequestedView: { view: View },
	SelectedView: { view: Schema.String },
	RequestedSaveView: SaveView,
	RequestedDeleteView: { view: Schema.String },
	RequestedEditField: { key: Schema.NullOr(Schema.String) },
	RequestedSaveField: { request: Schema.String, field: Property },
	RequestedDeleteField: { request: Schema.String, key: Schema.String },
	ClosedFieldEditor: {},
	RequestedEdit: Edit.fields,
	RequestedAction: { action: Schema.String, items: Schema.Array(Schema.String) },
	RequestedOpen: { item: Schema.String },
	RequestedCreate: { group: Schema.optional(Schema.String) },
	RequestedSubmit: { request: Schema.String, values: Schema.Record(Schema.String, Schema.Unknown) },
	ChoseMonth: { month: Schema.String },
	ClosedRecord: {},
	DraftedTitle: { title: Schema.String },
	SubmittedCreate: {},
	ToggledAssistant: {},
	PickedAssistantMode: { mode: AssistantMode },
	SentAssistant: { text: Schema.String },
	AcceptedAssistantChanges: { changes: Schema.Array(Schema.String), request: Schema.String },
	UndidAssistantChange: { change: Schema.String, request: Schema.String },
	DismissedAssistantChange: { change: Schema.String, request: Schema.String },
	OpenedAssistantTarget: { change: Schema.String },
})
type Message = typeof Message.Type

const styles = stylex.create({
	search: { width: "14rem", maxWidth: "38vw" },
	bar: { paddingInline: space.xl, paddingTop: space.md, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	stage: { position: "relative", display: "flex", flexDirection: "column", minWidth: 0, height: 560, overflow: "hidden" },
	scroll: { overflowY: "auto" },
	months: { position: "absolute", insetBlockStart: space.lg, insetInlineEnd: space.lg, display: "flex", gap: space.xs, zIndex: 1 },
	detail: { padding: space.xl, paddingBottom: 0 },
	// the assistant docks beside the record view; under it in a narrow frame
	dock: { display: "flex", flexDirection: { default: "row", "@container (max-width: 760px)": "column" }, minWidth: 0 },
	docked: { flexGrow: 1, minWidth: 0 },
	assistant: { flexShrink: 0, width: { default: "min(360px, 42%)", "@container (max-width: 760px)": "auto" }, height: 560,
		borderInlineStartWidth: { default: 1, "@container (max-width: 760px)": 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		borderBlockStartWidth: { default: 0, "@container (max-width: 760px)": 1 }, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	people: { display: "grid", gap: space.xs, margin: 0, padding: 0, listStyle: "none" },
	person: { display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: space.md, paddingBlock: space.sm,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, fontSize: font.sm },
	personName: { fontWeight: 500, color: color.fg },
	muted: { margin: 0, color: color.muted, fontSize: font.sm },
	about: { display: "grid", gap: space.sm },
	aboutTitle: { margin: 0, fontSize: font.sm, fontWeight: 600, color: color.muted },
	form: { paddingBlock: space.xl, paddingInline: space.lg, backgroundColor: color.app },
	formCard: { maxWidth: 620, marginInline: "auto", borderRadius: radius.lg, backgroundColor: color.panel,
		borderWidth: 1, borderStyle: "solid", borderColor: color.line },
})

// --- the app's rules: relations, computed values, refusals --------------------------------------------

const linked = (value: Value | undefined): ReadonlyArray<string> =>
	Array.isArray(value) ? value : typeof value === "string" && value !== "" ? [value] : []

const withValue = (record: Item, key: string, value: Value): Item =>
	key === TITLE ? { ...record, title: String(value ?? "") } : { ...record, values: { ...record.values, [key]: value } }

/** Each company's contacts, from each contact's company: the contact's side wins. */
const linkCompanies = (data: Data): Data => ({
	...data,
	Companies: data.Companies.map((company) => {
		const now = data.Contacts.filter((p) => linked(p.values["company"]).includes(company.id)).map((p) => p.id)
		const kept = linked(company.values["contacts"]).filter((id) => now.includes(id))
		return withValue(company, "contacts", [...kept, ...now.filter((id) => !kept.includes(id))])
	}),
})

/** The rollups and the formula, recomputed from the values they read. */
const compute = (data: Data): Data => ({
	Companies: data.Companies.map((company) => {
		const { arr, headcount } = company.values
		const { perSeat: _cell, ...cells } = company.cells ?? {}
		const zero = headcount === 0
		return {
			...company,
			values: {
				...company.values,
				people: linked(company.values["contacts"]).length,
				perSeat: zero || typeof arr !== "number" || typeof headcount !== "number" ? null : Math.round(arr / headcount),
			},
			cells: zero ? { ...cells, perSeat: { status: "error" as const, note: "Employees is 0, so ARR per seat divides by zero" } } : cells,
		}
	}),
	Contacts: data.Contacts.map((contact) => {
		const arrs = data.Companies.filter((c) => linked(contact.values["company"]).includes(c.id))
			.flatMap((c) => (typeof c.values["arr"] === "number" ? [c.values["arr"]] : []))
		return withValue(contact, "companyArr", arrs.length === 0 ? null : Math.max(...arrs))
	}),
})

const applyEdit = (data: Data, dataset: Dataset, item: string, key: string, value: Value): Data => {
	let next: Data = { ...data, [dataset]: data[dataset].map((r) => (r.id === item ? withValue(r, key, value) : r)) }
	if (dataset === "Companies" && key === "contacts") {
		const chosen = linked(value)
		next = { ...next, Contacts: next.Contacts.map((p) =>
			chosen.includes(p.id) ? withValue(p, "company", [item]) : linked(p.values["company"]).includes(item) ? withValue(p, "company", []) : p) }
	}
	if ((dataset === "Companies" && key === "contacts") || (dataset === "Contacts" && key === "company")) next = linkCompanies(next)
	return compute(next)
}

/** Why the app won't take this edit, or null when it will. */
const refusal = (data: Data, dataset: Dataset, item: string, key: string, value: Value): string | null => {
	const record = data[dataset].find((r) => r.id === item)
	if (dataset === "Companies" && key === "stage" && value === "won" && record !== undefined && linked(record.values["contracts"]).length === 0) {
		return `Attach a signed contract to ${record.title} before moving it to Won.`
	}
	return null
}

/** Fields with each relation's choices read from the records it links to, so new titles show up. */
const fieldsWithLinks = (fields: ReadonlyArray<Property>, data: Data): ReadonlyArray<Property> =>
	fields.map((field) => {
		const target = field.relation?.target
		return field.kind === "relation" && (target === "Companies" || target === "Contacts")
			? { ...field, options: data[target].map((r) => ({ value: r.id, label: r.title })) }
			: field
	})

const removeRecords = (data: Data, dataset: Dataset, ids: ReadonlyArray<string>): Data => {
	const other = dataset === "Companies" ? "Contacts" : "Companies"
	const key = dataset === "Companies" ? "company" : "contacts"
	const next: Data = {
		...data,
		[dataset]: data[dataset].filter((r) => !ids.includes(r.id)),
		[other]: data[other].map((r) => withValue(r, key, linked(r.values[key]).filter((id) => !ids.includes(id)))),
	}
	return compute(next)
}

const asValue = (value: unknown): Value =>
	value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? value
		: Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : null

const noun = { Companies: ["company", "companies"], Contacts: ["contact", "contacts"] } as const
const initialViews = { Companies: companyViews, Contacts: contactViews }
const shortcuts = { Companies: companyShortcuts, Contacts: contactShortcuts }
const listColumns = {
	Companies: [{ key: "stage" }, { key: "industry" }, { key: "health" }, { key: "owner", compact: true }],
	Contacts: [{ key: "company" }, { key: "role" }, { key: "engagement" }, { key: "owner", compact: true }],
} as const
const cards = {
	Companies: [{ key: "arr" }, { key: "health" }, { key: "industry" }, { key: "renewal" }, { key: "owner", compact: true }],
	Contacts: [{ key: "company" }, { key: "role" }, { key: "engagement" }, { key: "owner", compact: true }],
} as const
const actions = [{ id: "delete", label: "Delete", tone: "danger", consequential: true }] as const

/** The record page's body: a company's people, or where a contact works. */
const About = <M>(h: Html.H<M>, data: Data, dataset: Dataset, record: Item) => {
	const other = dataset === "Companies" ? data.Contacts : data.Companies
	const links = other.filter((r) => linked(record.values[dataset === "Companies" ? "contacts" : "company"]).includes(r.id))
	return h.section.attrs({ "aria-label": dataset === "Companies" ? "People" : "Company", ...sx(styles.about) }).children(
		h.h3.attrs(sx(styles.aboutTitle)).children(dataset === "Companies" ? `People at ${record.title}` : "Works at"),
		links.length === 0
			? h.p.attrs(sx(styles.muted)).children(dataset === "Companies" ? "No contacts linked yet. Add them under Contacts." : "Not linked to a company yet.")
			: h.ul.attrs(sx(styles.people)).children(links.map((r) => h.li.key(r.id).attrs(sx(styles.person)).children(
				h.span.attrs(sx(styles.personName)).children(r.title),
				h.span.attrs(sx(styles.muted)).children(String(dataset === "Companies" ? (r.values["role"] ?? "") : (r.values["industry"] ?? ""))),
				h.span.attrs(sx(styles.muted)).children(String(dataset === "Companies" ? (r.values["email"] ?? "") : (r.values["website"] ?? "")).replace(/^https:\/\//u, "")),
			))),
	)
}

/** Two linked tables in one base. Replace the in-memory reads and writes with your own data service. */
export const Tables = Html.component({
	name: "TablesStarter",
	model: Schema.Struct({
		data: Schema.Struct({ Companies: Schema.Array(Item), Contacts: Schema.Array(Item) }),
		fields: Schema.Struct({ Companies: Schema.Array(Property), Contacts: Schema.Array(Property) }),
		views: Schema.Struct({ Companies: Schema.Array(SavedView), Contacts: Schema.Array(SavedView) }),
		dataset: Dataset,
		/** the saved view shown, and the view as the person has changed it since */
		active: Schema.NullOr(Schema.String),
		view: View,
		query: Schema.String,
		month: Schema.String,
		outcomes: Schema.Array(Outcome),
		/** the field in the editor: its key, "" for a new one, null when closed */
		editingField: Schema.NullOr(Schema.String),
		fieldOutcome: Schema.NullOr(Outcome),
		formOutcome: Schema.NullOr(Outcome),
		opened: Schema.NullOr(Schema.String),
		/** the Add record dialog: the group it was asked from, or null when closed */
		creating: Schema.NullOr(Schema.Struct({ group: Schema.optional(Schema.String) })),
		draft: Schema.String,
		next: Schema.Number,
		/** the assistant beside the records: open, its mode, the conversation, and what it proposes */
		assistant: Schema.Struct({
			open: Schema.Boolean, mode: AssistantMode, messages: Schema.Array(ThreadMessage),
			changes: Schema.Array(ProposedChange), outcomes: Schema.Array(Outcome),
		}),
	}),
	message: Message,
	restore: false,
}).make({
	init: () => ({
		data: compute({ Companies: companiesSeed, Contacts: contactsSeed }),
		fields: { Companies: companyFields, Contacts: contactFields },
		views: initialViews,
		dataset: "Companies",
		active: companyViews[0]!.id,
		view: companyViews[0]!.view,
		query: "",
		month: "2026-12",
		outcomes: [],
		editingField: null,
		fieldOutcome: null,
		formOutcome: null,
		opened: null,
		creating: null,
		draft: "",
		next: 1,
		assistant: { open: false, mode: "build", messages: assistantGreeting, changes: assistantChanges, outcomes: [] },
	}),
	update: {
		SwitchedDataset: ($, { dataset }) => {
			const first = $.model.views[dataset][0]
			return $.evolve({ dataset, active: first?.id ?? null, view: first?.view ?? $.model.view, query: "", opened: null, formOutcome: null })
		},
		SearchedRecords: ($, { query }) => $.evolve({ query }),
		RequestedView: ($, { view }) => $.evolve({ view }),
		SelectedView: ($, { view }) => {
			const saved = $.model.views[$.model.dataset].find((v) => v.id === view)
			return saved === undefined ? $.model : $.evolve({ active: saved.id, view: saved.view, formOutcome: null })
		},
		RequestedSaveView: ($, { view, label, config }) => {
			const { dataset } = $.model
			if (view !== null) {
				return $.evolve({ views: (all) => ({ ...all, [dataset]: all[dataset].map((v) => (v.id === view ? { ...v, view: config } : v)) }) })
			}
			const id = `view-${$.model.next}`
			return $.evolve({ views: (all) => ({ ...all, [dataset]: [...all[dataset], { id, label, view: config }] }), active: id, next: (n) => n + 1 })
		},
		RequestedDeleteView: ($, { view }) => {
			const { dataset } = $.model
			const rest = $.model.views[dataset].filter((v) => v.id !== view)
			const showing = $.model.active === view
			return $.evolve({
				views: (all) => ({ ...all, [dataset]: rest }),
				active: showing ? (rest[0]?.id ?? null) : $.model.active,
				view: showing && rest[0] !== undefined ? rest[0].view : $.model.view,
			})
		},
		RequestedEditField: ($, { key }) => $.evolve({ editingField: key ?? "", fieldOutcome: null }),
		RequestedSaveField: ($, { request, field }) => {
			const { dataset } = $.model
			return $.evolve({
				fields: (all) => ({ ...all, [dataset]: all[dataset].some((f) => f.key === field.key)
					? all[dataset].map((f) => (f.key === field.key ? field : f)) : [...all[dataset], field] }),
				fieldOutcome: accepted(request),
			})
		},
		RequestedDeleteField: ($, { request, key }) => {
			const { dataset } = $.model
			return $.evolve({ fields: (all) => ({ ...all, [dataset]: all[dataset].filter((f) => f.key !== key) }), fieldOutcome: accepted(request) })
		},
		ClosedFieldEditor: ($) => $.evolve({ editingField: null }),
		RequestedEdit: ($, { request, item, key, value }) => {
			const { data, dataset } = $.model
			const reason = refusal(data, dataset, item, key, value)
			return reason !== null
				? $.evolve({ outcomes: (o) => [...o.slice(-40), refused(request, reason)] })
				: $.evolve({ data: applyEdit(data, dataset, item, key, value), outcomes: (o) => [...o.slice(-40), accepted(request)] })
		},
		ToggledAssistant: ($) => $.evolve({ assistant: (a) => ({ ...a, open: !a.open }) }),
		PickedAssistantMode: ($, { mode }) => $.evolve({ assistant: (a) => ({ ...a, mode }) }),
		// the sample answers at once; connect your agent service to reply and propose for real
		SentAssistant: ($, { text }) => $.evolve({ assistant: (a) => ({ ...a, messages: [...a.messages,
			{ id: `ask-${a.messages.length}`, actor: crmMe, at: sampleNow, body: text },
			{ id: `answer-${a.messages.length}`, actor: crmAssistant, at: sampleNow, body: a.mode === "build"
				? "The proposals below cover what I found. Accept the ones you agree with."
				: `${$.model.data.Companies.filter((c) => c.values["stage"] === "negotiation").length} companies are in negotiation; the biggest is Wayfinder at $240,000.` }] }) }),
		// each accepted change goes through the same rules as an edit in the grid: Won needs a contract
		AcceptedAssistantChanges: ($, { changes, request }) => {
			let data = $.model.data
			const applied: Array<string> = []
			let reason: string | null = null
			for (const id of changes) {
				const edit = assistantEdits[id]
				if (edit === undefined || $.model.assistant.changes.find((c) => c.id === id)?.status !== "proposed") continue
				const refusedWhy = refusal(data, edit.dataset, edit.item, edit.key, edit.after)
				if (refusedWhy !== null) { reason ??= refusedWhy; continue }
				data = applyEdit(data, edit.dataset, edit.item, edit.key, edit.after)
				applied.push(id)
			}
			return $.evolve({ data, assistant: (a) => ({ ...a,
				outcomes: [...a.outcomes.slice(-40), reason === null ? accepted(request) : refused(request, reason)],
				changes: a.changes.map((c) => applied.includes(c.id) ? { ...c, status: "accepted" as const } : c) }) })
		},
		UndidAssistantChange: ($, { change, request }) => {
			const edit = assistantEdits[change]
			if (edit === undefined) return $.model
			return $.evolve({ data: applyEdit($.model.data, edit.dataset, edit.item, edit.key, edit.before), assistant: (a) => ({ ...a,
				outcomes: [...a.outcomes.slice(-40), accepted(request)],
				changes: a.changes.map((c) => c.id === change ? { ...c, status: "undone" as const } : c) }) })
		},
		DismissedAssistantChange: ($, { change, request }) => $.evolve({ assistant: (a) => ({ ...a,
			outcomes: [...a.outcomes.slice(-40), accepted(request)],
			changes: a.changes.map((c) => c.id === change && c.status === "proposed" ? { ...c, status: "dismissed" as const } : c) }) }),
		// following a change's link opens its record, in its own table
		OpenedAssistantTarget: ($, { change }) => {
			const edit = assistantEdits[change]
			if (edit === undefined) return $.model
			if (edit.dataset === $.model.dataset) return $.evolve({ opened: edit.item })
			const first = $.model.views[edit.dataset][0]
			return $.evolve({ dataset: edit.dataset, active: first?.id ?? null, view: first?.view ?? $.model.view, query: "", opened: edit.item, formOutcome: null })
		},
		RequestedAction: ($, { action, items }) =>
			action === "delete" ? $.evolve({ data: removeRecords($.model.data, $.model.dataset, items), opened: null }) : $.model,
		RequestedOpen: ($, { item }) => $.evolve({ opened: item }),
		RequestedCreate: ($, { group }) => $.evolve({ creating: group === undefined ? {} : { group }, draft: "" }),
		RequestedSubmit: ($, { request, values }) => {
			const { dataset, next } = $.model
			const id = `new-${next}`
			const { title, ...rest } = values
			const record: Item = {
				id,
				title: typeof title === "string" && title.trim() !== "" ? title.trim() : `Untitled ${noun[dataset][0]}`,
				values: Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, asValue(v)])),
			}
			return $.evolve({
				data: (data) => compute(linkCompanies({ ...data, [dataset]: [record, ...data[dataset]] })),
				next: next + 1,
				formOutcome: accepted(request),
			})
		},
		ChoseMonth: ($, { month }) => $.evolve({ month }),
		ClosedRecord: ($) => $.evolve({ opened: null, creating: null }),
		DraftedTitle: ($, { title }) => $.evolve({ draft: title }),
		SubmittedCreate: ($) => {
			const { dataset, draft, next, creating, view } = $.model
			const title = draft.trim()
			if (creating === null || title === "") return $.model
			const group = creating.group !== undefined && view.groupBy !== null ? { [view.groupBy]: creating.group } : {}
			const record: Item = { id: `new-${next}`, title, values: dataset === "Companies" ? { stage: "lead", ...group } : group }
			return $.evolve({
				data: (data) => compute(linkCompanies({ ...data, [dataset]: [record, ...data[dataset]] })),
				creating: null,
				next: next + 1,
				query: "",
			})
		},
	},
	view: (h, model) => {
		const { data, dataset, view, query, month, outcomes, opened, creating, draft } = model
		const fields = fieldsWithLinks(model.fields[dataset], data)
		const views = model.views[dataset]
		const needle = query.trim().toLowerCase()
		const records = needle === "" ? data[dataset] : data[dataset].filter((r) => r.title.toLowerCase().includes(needle))
		const shown = filterItems(records, view.filter, fields).length
		const record = data[dataset].find((r) => r.id === opened)
		const one = noun[dataset][0]
		const editing = model.editingField === null || model.editingField === "" ? null : (fields.find((f) => f.key === model.editingField) ?? null)
		const common = {
			RequestedEdit: (e: Edit) => Message.RequestedEdit(e),
			RequestedOpen: ({ item }: { readonly item: string }) => Message.RequestedOpen({ item }),
			RequestedCreate: ({ group }: { readonly group?: string | undefined }) => Message.RequestedCreate(group === undefined ? {} : { group }),
			RequestedAction: ({ action, items }: { readonly action: string; readonly items: ReadonlyArray<string> }) => Message.RequestedAction({ action, items }),
			RequestedReorder: () => undefined,
			RequestedView: ({ view }: { readonly view: View }) => Message.RequestedView({ view }),
			Selected: () => undefined,
		}
		const key = `${dataset}:${model.active ?? "unsaved"}:${view.layout}`
		const recordView = (() => {
			switch (view.layout) {
				case "board":
					return Board(h, { key, props: { label: dataset, records, fields, view, shortcuts: shortcuts[dataset], outcomes, actions,
						card: cards[dataset], create: `New ${one}` }, onEmit: common })
				case "list":
					return List(h, { key, props: { label: dataset, records, fields, view, shortcuts: shortcuts[dataset], outcomes, actions,
						columns: listColumns[dataset], create: `New ${one}`, rowHeight: 40,
						empty: { title: `No ${noun[dataset][1]} match this view`, hint: "Change the filter or clear the search." } }, onEmit: common })
				case "calendar":
					return h.div.attrs(sx(styles.stage)).children(
						h.div.attrs({ role: "group", "aria-label": "Month", ...sx(styles.months) }).children(
							Button(h, { size: "sm", emphasis: "ghost" }).attr("aria-label", "Previous month").on("click", Message.ChoseMonth({ month: shiftMonth(month, -1) })).children("‹"),
							Button(h, { size: "sm", emphasis: "outline" }).on("click", Message.ChoseMonth({ month: "2026-12" })).children("Today"),
							Button(h, { size: "sm", emphasis: "ghost" }).attr("aria-label", "Next month").on("click", Message.ChoseMonth({ month: shiftMonth(month, 1) })).children("›"),
						),
						Calendar(h, { key, props: { label: dataset, records, fields, view, month, locale: "en-US" },
							onEmit: { ...common, RequestedMonth: ({ month }) => Message.ChoseMonth({ month }) } }),
					)
				case "form":
					return h.div.attrs(sx(styles.stage, styles.scroll, styles.form)).children(h.div.attrs(sx(styles.formCard)).children(
						FormView(h, { key, props: { label: `New ${one}`, records, fields, view, outcome: model.formOutcome, locale: "en-US" },
							onEmit: { ...common, RequestedSubmit: ({ request, values }) => Message.RequestedSubmit({ request, values }) } }),
					))
				default:
					return Table(h, { key, props: { label: dataset, records, fields, view, shortcuts: shortcuts[dataset], outcomes, actions,
						title: { label: dataset === "Companies" ? "Company" : "Name", width: 200, editable: true },
						create: `New ${one}`, openable: true, resizable: true, hideable: true, addColumn: "Add a field", rowHeight: 36,
						columnActions: [{ id: "edit", label: "Edit field" }] },
					onEmit: { ...common,
						RequestedAddColumn: () => Message.RequestedEditField({ key: null }),
						RequestedColumnAction: ({ key }) => Message.RequestedEditField({ key }),
						RequestedCellAction: () => undefined } })
			}
		})()
		const framed = view.layout === "calendar" || view.layout === "form" ? recordView : h.div.attrs(sx(styles.stage)).children(recordView)
		return Toaster(h, { children: [StarterShell(h, {
			name: "Fieldnotes", breadcrumb: "Customer CRM", current: dataset, tone: "pine", navLabel: "Base",
			nav: Dataset.literals.map((name) => StarterLink(h, { id: name, label: name, icon: name === "Contacts" ? "person" : "building",
				active: dataset === name, select: Message.SwitchedDataset({ dataset: name }), count: data[name].length })),
			actions: [
				h.div.attrs(sx(styles.search)).children(Input(h, { style: starter.control }).attrs({ type: "search", "aria-label": `Search ${dataset.toLowerCase()}`,
					placeholder: `Search ${dataset.toLowerCase()}…` }).value(query).on("input", ({ value }) => Message.SearchedRecords({ query: value }))),
				Toggle(h, { pressed: model.assistant.open, size: "sm" }).on("click", Message.ToggledAssistant()).children(StarterIcon(h, "chat"), "Assistant"),
				Button(h, { size: "sm", tone: "primary" }).on("click", Message.RequestedCreate({})).children(StarterIcon(h, "plus"), `New ${one}`),
			],
			children: [
				h.div.attrs(sx(styles.bar)).children(ViewToolbar(h, {
					key: dataset,
					props: { label: dataset, fields, view, views, active: model.active, layouts: ["table", "board", "list", "calendar", "form"],
						count: { shown, total: data[dataset].length }, can: ["editFields"], locale: "en-US" },
					onEmit: {
						RequestedView: ({ view }) => Message.RequestedView({ view }),
						SelectedView: ({ view }) => Message.SelectedView({ view }),
						RequestedSaveView: (e) => Message.RequestedSaveView(e),
						RequestedDeleteView: ({ view }) => Message.RequestedDeleteView({ view }),
						RequestedEditField: ({ key }) => Message.RequestedEditField({ key }),
					},
				})),
				// one frame whether the assistant is open or not, so the record view keeps its place
				h.div.attrs(sx(styles.dock)).children(
					h.div.attrs(sx(styles.docked)).children(framed),
					model.assistant.open && h.div.attrs(sx(styles.assistant)).children(AssistantPanel(h, {
							key: "assistant",
							props: { agent: crmAssistant, me: crmMe.id, mode: model.assistant.mode, messages: model.assistant.messages,
								changes: model.assistant.changes, outcomes: model.assistant.outcomes, context: "Customer CRM" },
							onEmit: {
								RequestedMode: ({ mode }) => Message.PickedAssistantMode({ mode }),
								Sent: ({ text }) => Message.SentAssistant({ text }),
								RequestedStop: () => undefined,
								RequestedAccept: ({ change, request }) => Message.AcceptedAssistantChanges({ changes: [change], request }),
								RequestedAcceptAll: ({ changes, request }) => Message.AcceptedAssistantChanges({ changes, request }),
								RequestedUndo: ({ change, request }) => Message.UndidAssistantChange({ change, request }),
								RequestedDismiss: ({ change, request }) => Message.DismissedAssistantChange({ change, request }),
								RequestedOpenTarget: ({ change }) => Message.OpenedAssistantTarget({ change }),
							},
						})),
				),
				FieldEditor(h, {
					props: { open: model.editingField !== null, field: editing, fields, outcome: model.fieldOutcome, can: ["delete"], locale: "en-US",
						targets: Dataset.literals.map((name) => ({ value: name, label: name, fields: model.fields[name] })) },
					onEmit: {
						RequestedSaveField: (e) => Message.RequestedSaveField(e),
						RequestedDeleteField: (e) => Message.RequestedDeleteField(e),
						RequestedClose: () => Message.ClosedFieldEditor(),
					},
				}),
				Dialog(h, { open: creating !== null, label: `New ${one}`, size: "sm", onClose: Message.ClosedRecord(), children: [
					h.form.attrs(sx(starter.modal)).on("submit", Message.SubmittedCreate()).children(
						DialogHeader(h, { title: `New ${one}` }),
						FormField(h, { id: "new-record-name", label: dataset === "Companies" ? "Company name" : "Full name" }, (attrs) =>
							Input(h).attrs({ ...attrs, required: "", autofocus: "" }).value(draft).on("input", ({ value }) => Message.DraftedTitle({ title: value }))),
						DialogFooter(h, [Button(h).on("click", Message.ClosedRecord()).children("Cancel"), Button(h, { tone: "primary" }).attr("type", "submit").children(`Create ${one}`)]),
					),
				] }),
				Dialog(h, { open: record !== undefined, label: `${one} details`, size: "lg", onClose: Message.ClosedRecord(), children: [
					record !== undefined && h.div.attrs(sx(styles.detail)).children(Detail(h, { key: record.id,
						props: { record, fields, outcomes, titleEditable: true, trail: ["Customer CRM", dataset], locale: "en-US" },
						slots: { body: About(h, data, dataset, record) },
						onEmit: { RequestedEdit: (e) => Message.RequestedEdit(e), RequestedAction: (e) => Message.RequestedAction(e) } })),
					DialogFooter(h, [Button(h).on("click", Message.ClosedRecord()).children("Close")]),
				] }),
			],
		})] })
	},
})
