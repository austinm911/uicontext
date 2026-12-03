import { Component, UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ShowText } from "./ShowText.ts"
import { Option, Schema } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Button } from "../Button.ts"
import { field as fieldStyles } from "../Controls.ts"
import { Popover } from "../Popover.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../tokens.stylex.ts"
import { AgentAvatar, AgentOption, AgentPicture } from "./AgentEditor.ts"
import { Notice, NoticeView, StatusBadge } from "./Status.ts"
import { StepPicker, StepPickerApp } from "./StepPicker.ts"
import { Outcome, pendingOf, refusalOf } from "../domain/Outcome.ts"
import { RunStatus } from "../domain/Run.ts"

// K-MAPPER: one step's setup, in the order a person works through it. Choose what the step does
// (from a searchable catalog of apps and events, or from plain lists), choose the account, then fill
// its fields. A field mixes typed text with data from earlier steps, shown as pills with the step
// they come from, their type and a sample value; "Insert data" opens a searchable list of every
// earlier step's output. A list or yes/no field can switch to a custom value mapped from data.
// Filters and paths take conditions. Then test the step: a trigger finds sample records to choose
// from, an action runs with the samples and shows what it returned.
//
// The app owns the setup. Lists and switches ask at once; text asks when the person leaves the field
// (`change`), and an inserted pill asks at once, so typing never sends a command per key.

export const MapperChoice = Schema.Struct({
	label: Schema.optional(Schema.String),
	value: Schema.NullOr(Schema.String),
	options: Schema.Array(AgentOption),
	placeholder: Schema.optional(Schema.String),
})
export type MapperChoice = typeof MapperChoice.Type

/** What kind of value a piece of data, or a field, holds. Shown as a hint, and checked against the field. */
export const MapperDataType = Schema.Literals(["text", "number", "date", "boolean", "list", "email", "url", "object"])
export type MapperDataType = typeof MapperDataType.Type

/** A comparison a condition can make: "equals", "is greater than", "exists" (unary takes no right side). */
export const MapperOperator = Schema.Struct({
	value: Schema.String,
	label: Schema.String,
	unary: Schema.optional(Schema.Boolean),
})
export type MapperOperator = typeof MapperOperator.Type

/** A filter's or a path's rules: data on the left, a comparison, and a value or more data on the right. */
export const MapperConditions = Schema.Struct({
	match: Schema.Literals(["all", "any"]),
	rules: Schema.Array(Schema.Struct({ left: Schema.String, op: Schema.String, right: Schema.String })),
})
export type MapperConditions = typeof MapperConditions.Type
const ConditionsJson = Schema.fromJsonString(MapperConditions)
const decodeConditions = Schema.decodeUnknownOption(ConditionsJson)
/** A conditions field's value, from its text; an empty or unreadable value is one blank rule. */
export const conditionsOf = (value: string): MapperConditions =>
	Option.getOrElse(decodeConditions(value), () => ({ match: "all" as const, rules: [{ left: "", op: "", right: "" }] }))
/** The text a conditions field sends as its value. */
export const encodeConditions = (conditions: MapperConditions) => Schema.encodeSync(ConditionsJson)(conditions)

export const MapperField = Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	/** text and long text take pills of data; a conditions field is a list of rules */
	kind: Schema.Literals(["text", "long", "select", "boolean", "conditions"]),
	value: Schema.String,
	required: Schema.optional(Schema.Boolean),
	hint: Schema.optional(Schema.String),
	placeholder: Schema.optional(Schema.String),
	/** what the field expects; data of another type gets a hint */
	type: Schema.optional(MapperDataType),
	/** a select field's choices */
	options: Schema.optional(Schema.Array(AgentOption)),
	/** a select's choices come from the account: still loading, or they couldn't be loaded */
	optionsStatus: Schema.optional(Schema.Literals(["loading", "error"])),
	/** a select or yes/no field can switch to a custom value, mapped from data */
	mappable: Schema.optional(Schema.Boolean),
	/** a conditions field's comparisons */
	operators: Schema.optional(Schema.Array(MapperOperator)),
	/** the app's reading of the value: "Not a valid email" */
	error: Schema.optional(Schema.String),
})
export type MapperField = typeof MapperField.Type

/** Data from an earlier step that a field can use. */
export const MapperData = Schema.Struct({
	step: Schema.String,
	/** "1. New form response" */
	label: Schema.String,
	/** the step's app, for its icon */
	app: Schema.optional(Schema.String),
	picture: Schema.optional(AgentPicture),
	fields: Schema.Array(
		Schema.Struct({
			path: Schema.String,
			label: Schema.String,
			type: Schema.optional(MapperDataType),
			sample: Schema.optional(Schema.String),
		}),
	),
})
export type MapperData = typeof MapperData.Type

export const MapperTest = Schema.Struct({
	/** the last test run's status; absent until the step is tested */
	status: Schema.optional(RunStatus),
	/** what a test does: "Testing creates a real contact and uses 1 task." */
	note: Schema.optional(Schema.String),
	/** the setup changed since the last test */
	stale: Schema.optional(Schema.Boolean),
	/** a trigger's test finds records; the person picks the one later steps use as their sample */
	samples: Schema.optional(
		Schema.Struct({
			value: Schema.NullOr(Schema.String),
			options: Schema.Array(Schema.Struct({ id: Schema.String, label: Schema.String, detail: Schema.optional(Schema.String) })),
		}),
	),
	/** what the step returned, as rows: "Contact ID", "c_8124" */
	fields: Schema.optional(Schema.Array(Schema.Struct({ label: Schema.String, value: Schema.String }))),
	/** the result, already formatted (often JSON) */
	output: Schema.optional(Schema.String),
	error: Schema.optional(Schema.String),
})
export type MapperTest = typeof MapperTest.Type

/** Choose what the step does from a catalog (K-STEP-PICKER) instead of the `app` and `event` lists. */
export const MapperCatalog = Schema.Struct({
	apps: Schema.Array(StepPickerApp),
	for: Schema.Literals(["trigger", "action"]),
	recent: Schema.optional(Schema.Array(Schema.String)),
})
export type MapperCatalog = typeof MapperCatalog.Type

export const StepConfiguratorCapability = Schema.Literals(["test", "connect", "rename", "change"])
export type StepConfiguratorCapability = typeof StepConfiguratorCapability.Type

export const StepConfiguratorProps = Schema.Struct({
	/** the step's id, sent back with every request */
	id: Schema.String,
	/** "2. Create contact" */
	title: Schema.String,
	/** which app the step uses, and the apps to choose from */
	app: MapperChoice,
	/** shown once there's an app */
	event: Schema.optional(MapperChoice),
	/** the catalog to choose the app and event from; replaces the `app` and `event` lists */
	catalog: Schema.optional(MapperCatalog),
	/** shown once there's an event that needs one; `reconnect` says why the chosen account needs signing in again */
	account: Schema.optional(
		Schema.Struct({
			...MapperChoice.fields,
			connectLabel: Schema.optional(Schema.String),
			reconnect: Schema.optional(Schema.String),
		}),
	),
	/** the step's inputs, shown once the app, event and account are chosen */
	fields: Schema.optional(Schema.Array(MapperField)),
	/** data from earlier steps, with samples, that fields can insert */
	data: Schema.optional(Schema.Array(MapperData)),
	/** the last test of the step and what testing does */
	test: Schema.optional(MapperTest),
	/** what the viewer may do: test the step, connect an account, rename it, change its app */
	can: Schema.Array(StepConfiguratorCapability),
	/** why the step can't be changed; shows its setup without controls */
	readOnly: Schema.optional(Notice),
	/** the app's answer to the request in flight; its request is "app", "event", "account", "field", "test", "connect", "rename" or "sample" */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
	/** the id agents know this step by; `step:<id>` by default */
	agentId: Schema.optional(Schema.String),
	/** move focus to the catalog's search when it shows, as for a step just added */
	autoFocus: Schema.optional(Schema.Boolean),
})
export type StepConfiguratorProps = typeof StepConfiguratorProps.Type

const StepConfiguratorModel = Schema.Struct({
	/** text the person typed, by editor id, until it's committed and the value comes back */
	drafts: Schema.Record(Schema.String, Schema.String),
	/** editors whose draft went out on `change` */
	sent: Schema.Array(Schema.String),
	/** where the caret was in each editor, as an offset into its whole value */
	carets: Schema.Record(Schema.String, Schema.Number),
	/** the editor whose data list is open */
	picking: Schema.NullOr(Schema.String),
	pickQuery: Schema.String,
	pickActive: Schema.NullOr(Schema.String),
	/** select and yes/no fields switched to a custom value */
	custom: Schema.Array(Schema.String),
	/** the catalog is open to change what the step does */
	changing: Schema.Boolean,
	/** the step's new name while it's being renamed */
	renaming: Schema.NullOr(Schema.String),
})
type StepConfiguratorModel = typeof StepConfiguratorModel.Type

const StepConfiguratorMessage = UiSchema.TaggedEnum({
	ChoseApp: { value: Schema.String },
	ChoseEvent: { value: Schema.String },
	PickedStepPicker: { app: Schema.String, event: Schema.String },
	ClickedChange: {},
	RequestedCloseStepPicker: {},
	ChoseAccount: { value: Schema.String },
	ClickedConnect: {},
	ClickedReconnect: {},
	ClickedRefreshOptions: { field: Schema.String },
	/** an editor's text segment changed; `segment` counts the text runs between pills */
	UpdatedField: {
		field: Schema.String,
		text: Schema.String,
		caret: Schema.optional(Schema.NullOr(Schema.Number)),
		segment: Schema.optional(Schema.Number),
	},
	MovedCaret: { field: Schema.String, caret: Schema.NullOr(Schema.Number), segment: Schema.optional(Schema.Number) },
	PressedSegmentKey: {
		field: Schema.String,
		segment: Schema.Number,
		key: Schema.String,
		start: Schema.Number,
		end: Schema.Number,
	},
	CommittedField: { field: Schema.String },
	/** set and commit a field at once: a select, a switch, or an agent filling it in */
	SetField: { field: Schema.String, value: Schema.String },
	InsertedData: { field: Schema.String, token: Schema.String },
	ClickedRemoveToken: { field: Schema.String, index: Schema.Number },
	ToggledDataPicker: { field: Schema.String, open: Schema.Boolean },
	UpdatedDataQuery: { query: Schema.String },
	PressedDataKey: { key: Schema.String },
	HoveredData: { token: Schema.String },
	ClickedCustom: { field: Schema.String, custom: Schema.Boolean },
	ChoseMatch: { field: Schema.String, match: Schema.Literals(["all", "any"]) },
	ChoseOperator: { field: Schema.String, index: Schema.Number, op: Schema.String },
	ClickedAddRule: { field: Schema.String },
	ClickedRemoveRule: { field: Schema.String, index: Schema.Number },
	ChoseSample: { sample: Schema.String },
	ClickedRename: {},
	UpdatedName: { name: Schema.String },
	PressedNameKey: { key: Schema.String },
	CommittedName: {},
	ClickedTest: {},
})
type StepConfiguratorMessage = typeof StepConfiguratorMessage.Type

export const StepConfiguratorEvents = UiSchema.TaggedEnum({
	/** the person picked an app for the step */
	RequestedApp: { id: Schema.String, app: Schema.String },
	/** the person picked the app's event or action */
	RequestedEvent: { id: Schema.String, event: Schema.String },
	/** the person picked an app and its event at once, from the catalog */
	RequestedAppEvent: { id: Schema.String, app: Schema.String, event: Schema.String },
	/** the person picked a connected account */
	RequestedAccount: { id: Schema.String, account: Schema.String },
	/** start connecting an account (the app runs the sign-in); `account` names one to sign in to again */
	RequestedConnect: { id: Schema.String, account: Schema.optionalKey(Schema.String) },
	/** load a select field's choices again */
	RequestedOptions: { id: Schema.String, field: Schema.String },
	/** a field's new value: when a text field is left, a pill goes in or out, or a select or switch changes */
	RequestedField: { id: Schema.String, field: Schema.String, value: Schema.String },
	/** the person chose the record later steps use as their sample */
	RequestedSample: { id: Schema.String, sample: Schema.String },
	/** the step's new name */
	RequestedRename: { id: Schema.String, title: Schema.String },
	/** run a test of the step */
	RequestedTest: { id: Schema.String },
})

const SegmentRef = Html.ref("StepConfigurator.segment", "textarea")
const DataSearchRef = Html.ref("StepConfigurator.dataSearch", "input")
const DataOptionRef = Html.ref("StepConfigurator.dataOption", "li")
const NameRef = Html.ref("StepConfigurator.name", "input")
const silent = () => Component.noop

const TOKEN = /\{\{([^{}]+)\}\}/gu
const tokenOf = (step: string, path: string) => `{{${step}.${path}}}`

/** A value as text runs and the pills between them: always one more text than pills. */
export const segmentsOf = (value: string) => {
	const texts: Array<string> = []
	const pills: Array<string> = []
	let at = 0
	for (const match of value.matchAll(TOKEN)) {
		texts.push(value.slice(at, match.index))
		pills.push(match[0])
		at = match.index + match[0].length
	}
	texts.push(value.slice(at))
	return { texts, pills }
}
const join = (texts: ReadonlyArray<string>, pills: ReadonlyArray<string>) =>
	texts.map((t, i) => t + (pills[i] ?? "")).join("")
/** Where text run `segment` starts in the whole value. */
const offsetOf = (texts: ReadonlyArray<string>, pills: ReadonlyArray<string>, segment: number) =>
	texts.slice(0, segment).reduce((n, t, i) => n + t.length + (pills[i]?.length ?? 0), 0)
/** The text run and offset in it for a caret in the whole value; a caret inside a pill goes after it. */
const locate = (value: string, caret: number) => {
	const { texts, pills } = segmentsOf(value)
	let start = 0
	for (let i = 0; i < texts.length; i++) {
		const end = start + texts[i]!.length
		if (caret <= end) return { segment: i, offset: Math.max(0, caret - start) }
		const after = end + (pills[i]?.length ?? 0)
		if (caret < after) return { segment: i + 1, offset: 0 }
		start = after
	}
	return { segment: texts.length - 1, offset: texts.at(-1)?.length ?? 0 }
}

// An editor is one place text and pills are typed: a text field (its id), or one side of a
// condition (`field#rule#left`). Its value is read from, and written back into, its field's value.
const RULE = "#"
const editorParts = (editor: string) => {
	const [field = editor, rule, side] = editor.split(RULE)
	return rule === undefined ? { field, rule: null, side: null } : { field, rule: Number(rule), side: side === "right" ? ("right" as const) : ("left" as const) }
}
const ruleEditor = (field: string, rule: number, side: "left" | "right") => `${field}${RULE}${rule}${RULE}${side}`

const editable = (p: StepConfiguratorProps) => p.readOnly === undefined
const idle = (p: StepConfiguratorProps) => pendingOf(p.outcome) === null
const fieldOf = (p: StepConfiguratorProps, id: string) => p.fields?.find((f) => f.id === id)
const storedOf = (p: StepConfiguratorProps, editor: string) => {
	const { field, rule, side } = editorParts(editor)
	const f = fieldOf(p, field)
	if (f === undefined) return undefined
	if (rule === null) return f.value
	return conditionsOf(f.value).rules[rule]?.[side ?? "left"]
}
const live = (m: StepConfiguratorModel, p: StepConfiguratorProps, editor: string) => {
	const draft = m.drafts[editor]
	const stored = storedOf(p, editor)
	return (
		draft !== undefined &&
		stored !== undefined &&
		draft !== stored &&
		(!m.sent.includes(editor) || pendingOf(p.outcome) === "field" || refusalOf(p.outcome) !== null)
	)
}
const shownOf = (m: StepConfiguratorModel, p: StepConfiguratorProps, editor: string) =>
	live(m, p, editor) ? (m.drafts[editor] ?? "") : (storedOf(p, editor) ?? "")
/** The field's whole value with this editor's text in it: what a RequestedField carries. */
const fieldValueWith = (m: StepConfiguratorModel, p: StepConfiguratorProps, editor: string, text: string) => {
	const { field, rule, side } = editorParts(editor)
	const f = fieldOf(p, field)
	if (f === undefined) return undefined
	if (rule === null) return { field, value: text }
	const conditions = conditionsOf(f.value)
	const rules = conditions.rules.map((r, i) => {
		const left = i === rule && side === "left" ? text : shownOf(m, p, ruleEditor(field, i, "left"))
		const right = i === rule && side === "right" ? text : shownOf(m, p, ruleEditor(field, i, "right"))
		return { ...r, left, right }
	})
	return { field, value: encodeConditions({ ...conditions, rules }) }
}
const chosen = (c: MapperChoice | undefined, value: string) => {
	const option = c?.options.find((o) => o.value === value)
	return option === undefined ? `${value} isn't offered.` : option.disabled
}
const tokens = (p: StepConfiguratorProps) =>
	(p.data ?? []).flatMap((d) => d.fields.map((f) => ({ token: tokenOf(d.step, f.path), step: d, field: f })))
const tokenInfo = (p: StepConfiguratorProps, token: string) => tokens(p).find((t) => t.token === token)
const isCustom = (m: StepConfiguratorModel, f: MapperField) =>
	f.kind !== "conditions" && f.kind !== "text" && f.kind !== "long" && (m.custom.includes(f.id) || f.value.includes("{{"))
const filled = (m: StepConfiguratorModel, p: StepConfiguratorProps, f: MapperField) => {
	if (f.kind !== "conditions") return shownOf(m, p, f.id).trim() !== ""
	return conditionsOf(f.value).rules.some((r, i) => shownOf(m, p, ruleEditor(f.id, i, "left")).trim() !== "" && r.op !== "")
}
const missing = (m: StepConfiguratorModel, p: StepConfiguratorProps) =>
	(p.fields ?? []).filter((f) => f.required === true && !filled(m, p, f))
/** Pills whose data is gone: the step was removed, or moved after this one. */
const broken = (m: StepConfiguratorModel, p: StepConfiguratorProps) =>
	(p.fields ?? []).filter((f) => {
		const text = f.kind === "conditions" ? f.value : shownOf(m, p, f.id)
		return [...text.matchAll(TOKEN)].some((t) => tokenInfo(p, t[0]) === undefined)
	})
const setupDone = (p: StepConfiguratorProps) =>
	p.app.value !== null &&
	(p.event === undefined || (p.event.value ?? "") !== "") &&
	(p.account === undefined || (p.account.value !== null && p.account.reconnect === undefined))
const canTest = (m: StepConfiguratorModel, p: StepConfiguratorProps) =>
	p.can.includes("test") && editable(p) && idle(p) && setupDone(p) && missing(m, p).length === 0 && broken(m, p).length === 0

const withoutKey = (record: Readonly<Record<string, string>>, key: string) =>
	Object.fromEntries(Object.entries(record).filter(([k]) => k !== key))

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text)

const typeWords: Record<MapperDataType, string> = {
	text: "Text",
	number: "Number",
	date: "Date",
	boolean: "Yes/no",
	list: "List",
	email: "Email",
	url: "Link",
	object: "Object",
}
/** Data of this type fits a field expecting that type. Text fits text, email and link fields. */
const fits = (expected: MapperDataType | undefined, actual: MapperDataType | undefined) =>
	expected === undefined ||
	actual === undefined ||
	expected === actual ||
	(expected === "text" && actual !== "object" && actual !== "list") ||
	(actual === "text" && (expected === "email" || expected === "url"))
/** The value with each pill's sample in its place: what a test would send. */
const resolved = (p: StepConfiguratorProps, value: string) =>
	value.replaceAll(TOKEN, (token) => tokenInfo(p, token)?.field.sample ?? "…")

/** The data list for an open editor: matches for the search, grouped by step. */
const dataGroups = (m: StepConfiguratorModel, p: StepConfiguratorProps) => {
	const words = m.pickQuery.toLowerCase().split(/\s+/u).filter((w) => w !== "")
	return (p.data ?? [])
		.map((d) => ({
			step: d,
			fields: d.fields.filter((f) => {
				const hay = `${d.label} ${f.label} ${f.path} ${f.sample ?? ""}`.toLowerCase()
				return words.every((w) => hay.includes(w))
			}),
		}))
		.filter((g) => g.fields.length > 0)
}
const dataOptions = (m: StepConfiguratorModel, p: StepConfiguratorProps) =>
	dataGroups(m, p).flatMap((g) => g.fields.map((f) => tokenOf(g.step.step, f.path)))
const dataActive = (m: StepConfiguratorModel, p: StepConfiguratorProps) => {
	const all = dataOptions(m, p)
	return all.find((t) => t === m.pickActive) ?? all[0]
}

/** Agents choose the app, event and account, set fields (tokens included), and run a test. */
const StepConfiguratorAgent = Agent.contract({
	component: "StepConfigurator",
	message: StepConfiguratorMessage,
	id: (props: StepConfiguratorProps) => props.agentId ?? `step:${props.id}`,
	label: (_model: StepConfiguratorModel, props: StepConfiguratorProps) => `Step setup: ${props.title}`,
	snapshot: {
		schema: Schema.Struct({
			app: Schema.NullOr(Schema.String),
			event: Schema.NullOr(Schema.String),
			account: Schema.NullOr(Schema.String),
			fields: Schema.Array(
				Schema.Struct({
					id: Schema.String,
					label: Schema.String,
					kind: Schema.String,
					value: Schema.String,
					required: Schema.Boolean,
					error: Schema.NullOr(Schema.String),
				}),
			),
			test: Schema.NullOr(Schema.Struct({ status: Schema.NullOr(Schema.String), result: Schema.NullOr(Schema.String) })),
			readOnly: Schema.NullOr(Schema.String),
			outcome: Schema.NullOr(Outcome),
		}),
		from: (m: StepConfiguratorModel, p: StepConfiguratorProps) => ({
			app: p.app.value,
			event: p.event?.value ?? null,
			account: p.account?.value ?? null,
			fields: (p.fields ?? []).map((f) => ({
				id: f.id,
				label: f.label,
				kind: f.kind,
				value: clip(f.kind === "conditions" ? f.value : shownOf(m, p, f.id), 240),
				required: f.required === true,
				error: f.error ?? null,
			})),
			test:
				p.test === undefined
					? null
					: { status: p.test.status ?? null, result: p.test.error ?? (p.test.output === undefined ? null : clip(p.test.output, 300)) },
			readOnly: p.readOnly?.text ?? null,
			outcome: p.outcome ?? null,
		}),
	},
	choices: (_m: StepConfiguratorModel, p: StepConfiguratorProps) => [
		...(p.catalog?.apps ?? []).flatMap((a) =>
			a.disabled !== undefined
				? []
				: a.events.flatMap((e) =>
						e.disabled === undefined && (p.catalog?.for === "trigger" ? e.kind === "trigger" : e.kind !== "trigger")
							? [{ value: `${a.id}/${e.id}`, label: `Step: ${a.name} › ${e.label}` }]
							: [],
					),
		),
		...p.app.options.flatMap((o) => (o.disabled === undefined ? [{ value: `app:${o.value}`, label: `App: ${o.label}` }] : [])),
		...(p.event?.options ?? []).flatMap((o) =>
			o.disabled === undefined ? [{ value: `event:${o.value}`, label: `Event: ${o.label}` }] : [],
		),
		...(p.account?.options ?? []).flatMap((o) =>
			o.disabled === undefined ? [{ value: `account:${o.value}`, label: `Account: ${o.label}` }] : [],
		),
		...tokens(p).map((t) => ({
			value: t.token,
			label: `Data: ${t.step.label} › ${t.field.label}${t.field.sample === undefined ? "" : ` (${clip(t.field.sample, 40)})`}`,
		})),
	],
	actions: {
		ChoseApp: {
			description: "Choose the app by value (see page_query)",
			enabled: (_m, p) => editable(p) && idle(p) && p.catalog === undefined,
			check: (_m, p, message: { readonly value: string }) => chosen(p.app, message.value),
		},
		ChoseEvent: {
			description: "Choose the event by value",
			enabled: (_m, p) => editable(p) && idle(p) && p.event !== undefined && p.catalog === undefined,
			check: (_m, p, message: { readonly value: string }) => chosen(p.event, message.value),
		},
		PickedStepPicker: {
			description: "Choose what the step does from the catalog, by app id and event id (choices app/event)",
			enabled: (_m, p) => editable(p) && idle(p) && p.catalog !== undefined,
			check: (_m, p, message: { readonly app: string; readonly event: string }) => {
				const app = p.catalog?.apps.find((a) => a.id === message.app)
				const event = app?.events.find((e) => e.id === message.event)
				return app === undefined || event === undefined ? `${message.app}/${message.event} isn't offered.` : (app.disabled ?? event.disabled)
			},
		},
		ChoseAccount: {
			description: "Choose the account by value",
			enabled: (_m, p) => editable(p) && idle(p) && p.account !== undefined,
			check: (_m, p, message: { readonly value: string }) => chosen(p.account, message.value),
		},
		ClickedConnect: {
			description: "Start connecting a new account (a person signs in)",
			enabled: (_m, p) => editable(p) && idle(p) && p.account !== undefined && p.can.includes("connect"),
		},
		SetField: {
			description: "Set a field by id. Map data with {{step.path}} tokens from page_query; a conditions field takes JSON {match, rules:[{left, op, right}]}.",
			enabled: (_m, p) => editable(p) && (p.fields ?? []).length > 0,
			check: (_m, p, message: { readonly field: string; readonly value: string }) => {
				const f = fieldOf(p, message.field)
				if (f === undefined) return `${message.field} isn't a field here.`
				if (f.kind === "select" && !message.value.includes("{{")) return chosen({ value: null, options: f.options ?? [] }, message.value)
				if (f.kind === "boolean" && message.value !== "true" && message.value !== "false" && !message.value.includes("{{"))
					return "Use true or false, or map data."
				if (f.kind === "conditions" && Option.isNone(decodeConditions(message.value))) return "Use {match: all|any, rules: [{left, op, right}]}."
				return undefined
			},
		},
		ChoseSample: {
			description: "Choose the sample record later steps use",
			enabled: (_m, p) => editable(p) && (p.test?.samples?.options.length ?? 0) > 0,
			check: (_m, p, message: { readonly sample: string }) =>
				p.test?.samples?.options.some((o) => o.id === message.sample) === true ? undefined : `${message.sample} isn't a sample here.`,
		},
		ClickedTest: { description: "Test the step with the data it maps", enabled: (m, p) => canTest(m, p) },
	},
})

const coarse = "@media (pointer: coarse)"
const styles = stylex.create({
	wrap: { display: "flex", flexDirection: "column", gap: space.lg, maxWidth: 560, minWidth: 0, color: color.fg, fontSize: font.base },
	titleRow: { display: "flex", alignItems: "center", gap: space.sm, minWidth: 0 },
	h: { margin: 0, flexGrow: 1, minWidth: 0, fontSize: font.lg, fontWeight: 600, letterSpacing: "-0.01em", overflowWrap: "anywhere" },
	nameInput: { flexGrow: 1, minWidth: 0, fontSize: font.lg, fontWeight: 600 },
	group: {
		display: "flex",
		flexDirection: "column",
		gap: space.lg,
		minWidth: 0,
		margin: 0,
		padding: { default: space.xl, "@container (max-width: 420px)": space.lg },
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.overlay,
		boxShadow: shadow.sm,
	},
	legend: {
		float: "inline-start",
		width: "100%",
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		padding: 0,
		fontSize: font.sm,
		fontWeight: 600,
		color: color.fg,
	},
	step: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		width: 18,
		height: 18,
		borderRadius: radius.full,
		backgroundColor: color.selected,
		fontSize: font.xs,
		fontWeight: 500,
		color: color.muted,
		fontVariantNumeric: "tabular-nums",
	},
	stepDone: { backgroundColor: color.fg, color: color.accentFg },
	labelRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, minHeight: 28 },
	labelText: { fontSize: font.sm, fontWeight: 500, color: color.fg },
	required: { color: color.danger, marginInlineStart: space.xxs },
	chosen: {
		display: "grid",
		gridTemplateColumns: "auto minmax(0, 1fr) auto",
		alignItems: "center",
		columnGap: space.md,
		padding: space.md,
		borderRadius: radius.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
	chosenText: { display: "flex", flexDirection: "column", minWidth: 0 },
	chosenApp: { fontSize: font.xs, color: color.muted },
	chosenEvent: { fontWeight: 600, overflowWrap: "anywhere" },
	pickerBox: { display: "flex", flexDirection: "column", maxHeight: 440, minHeight: 0 },
	// the pill editor: text runs and pills flow and wrap like one field
	editor: {
		boxSizing: "border-box",
		display: "flex",
		flexWrap: "wrap",
		alignItems: "center",
		gap: space.xxs,
		minHeight: { default: 34, [coarse]: 44 },
		paddingBlock: space.xs,
		paddingInline: space.md,
		borderRadius: radius.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: color.controlLine, ":focus-within": color.fg },
		backgroundColor: color.panel,
		boxShadow: { default: "none", ":focus-within": `0 0 0 3px color-mix(in srgb, ${color.fg} 8%, transparent)` },
		transitionProperty: "border-color, box-shadow",
		transitionDuration: motion.fast,
		cursor: "text",
	},
	editorLong: { minHeight: 76, alignItems: "flex-start", alignContent: "flex-start" },
	editorInvalid: { borderColor: { default: color.danger, ":focus-within": color.danger } },
	segment: {
		boxSizing: "border-box",
		minWidth: 6,
		maxWidth: "100%",
		height: "auto",
		minHeight: 22,
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: color.fg,
		fontFamily: "inherit",
		fontSize: { default: font.base, [coarse]: "1rem", "@media (pointer: coarse)": "1rem" },
		lineHeight: 1.45,
		resize: "none",
		overflow: "hidden",
		fieldSizing: "content",
		outline: "none",
		"::placeholder": { color: color.faint },
	},
	segmentLast: { flexGrow: 1, minWidth: 48 },
	pill: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		maxWidth: "100%",
		minWidth: 0,
		height: 22,
		paddingInlineStart: space.xxs,
		paddingInlineEnd: 0,
		borderRadius: radius.sm,
		backgroundColor: `color-mix(in srgb, ${color.accent} 10%, ${color.panel})`,
		boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color.accent} 24%, transparent)`,
		fontSize: font.sm,
		color: color.fg,
		whiteSpace: "nowrap",
	},
	pillBroken: {
		backgroundColor: `color-mix(in srgb, ${color.danger} 12%, ${color.panel})`,
		boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color.danger} 40%, transparent)`,
		color: color.danger,
	},
	pillStep: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		minWidth: 16,
		height: 16,
		paddingInline: 3,
		borderRadius: 3,
		backgroundColor: color.fg,
		color: color.accentFg,
		fontSize: 10,
		fontWeight: 600,
		fontVariantNumeric: "tabular-nums",
	},
	pillLabel: { overflow: "hidden", textOverflow: "ellipsis", fontWeight: 500 },
	pillSample: { overflow: "hidden", textOverflow: "ellipsis", color: color.muted, maxWidth: 140 },
	pillRemove: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		width: { default: 20, [coarse]: 32 },
		height: { default: 22, [coarse]: 32 },
		padding: 0,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		fontSize: font.sm,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	insert: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		height: { default: 26, [coarse]: 40 },
		paddingInline: space.sm,
		borderRadius: radius.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.xs,
		fontWeight: 500,
		whiteSpace: "nowrap",
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 1,
	},
	insertIcon: { fontFamily: font.mono, color: color.muted },
	linkButton: {
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: color.muted,
		fontFamily: "inherit",
		fontSize: font.xs,
		textDecoration: { default: "underline", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": "underline" } },
		textUnderlineOffset: 2,
		cursor: "pointer",
		minHeight: { default: null, [coarse]: 40 },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	tools: { display: "inline-flex", alignItems: "center", gap: space.sm },
	preview: { margin: 0, fontSize: font.xs, color: color.muted, overflowWrap: "anywhere" },
	previewValue: { color: color.fg },
	// the data list, in a popover beside the field
	dataPop: { width: "min(92vw, 360px)", maxHeight: "min(60dvh, 440px)", padding: 0, display: "flex", flexDirection: "column" },
	dataSearch: {
		boxSizing: "border-box",
		width: "100%",
		height: { default: 38, [coarse]: 44 },
		paddingInline: space.md,
		borderWidth: 0,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
		backgroundColor: "transparent",
		color: color.fg,
		fontFamily: "inherit",
		fontSize: { default: font.sm, [coarse]: "1rem", "@media (pointer: coarse)": "1rem" },
		outline: "none",
		"::placeholder": { color: color.faint },
	},
	dataList: { margin: 0, padding: space.xs, listStyle: "none", overflowY: "auto", overscrollBehavior: "contain" },
	dataGroup: { margin: 0, padding: 0, listStyle: "none" },
	dataHead: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		paddingInline: space.sm,
		paddingTop: space.sm,
		paddingBottom: space.xs,
		fontSize: font.xs,
		fontWeight: 600,
		color: color.muted,
	},
	dataOption: {
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr) auto",
		alignItems: "center",
		columnGap: space.md,
		minHeight: { default: 36, [coarse]: 44 },
		paddingBlock: space.xs,
		paddingInline: space.sm,
		borderRadius: radius.md,
		cursor: "pointer",
		scrollMarginBlock: space.md,
	},
	dataOptionActive: { backgroundColor: color.hover },
	dataText: { display: "flex", flexDirection: "column", minWidth: 0 },
	dataLabel: { fontSize: font.sm, fontWeight: 500 },
	dataSample: { fontSize: font.xs, color: color.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	dataType: {
		paddingInline: space.sm,
		height: 18,
		display: "inline-flex",
		alignItems: "center",
		borderRadius: radius.full,
		backgroundColor: color.selected,
		fontSize: 10,
		fontWeight: 500,
		color: color.muted,
		whiteSpace: "nowrap",
	},
	dataEmpty: { margin: 0, padding: space.lg, fontSize: font.sm, color: color.muted },
	note: { margin: 0, fontSize: font.sm, color: color.muted },
	warn: { margin: 0, fontSize: font.sm, color: color.warning },
	error: { margin: 0, fontSize: font.sm, color: color.danger },
	check: { display: "flex", alignItems: "center", gap: space.sm, fontSize: font.sm, minHeight: { default: 28, [coarse]: 44 } },
	box: { width: 16, height: 16, margin: 0, accentColor: color.accent },
	row: { display: "flex", alignItems: "center", gap: space.md, flexWrap: "wrap" },
	reconnect: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: space.sm },
	// a condition: data, a comparison, a value; stacked when the panel is narrow
	rules: { display: "flex", flexDirection: "column", gap: space.md },
	matchRow: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.sm, fontSize: font.sm, color: color.muted },
	matchSelect: { width: "auto", height: 28 },
	rule: {
		display: "grid",
		gridTemplateColumns: { default: "minmax(0, 1fr) minmax(7rem, auto) minmax(0, 1fr) auto", "@container (max-width: 480px)": "minmax(0, 1fr) auto" },
		alignItems: "start",
		gap: space.sm,
		padding: { default: 0, "@container (max-width: 480px)": space.md },
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", "@container (max-width: 480px)": color.panel },
		boxShadow: { default: "none", "@container (max-width: 480px)": `inset 0 0 0 1px ${color.line}` },
	},
	ruleCell: { minWidth: 0, gridColumn: { default: "auto", "@container (max-width: 480px)": "1 / 2" } },
	ruleRemove: { gridColumn: { default: "auto", "@container (max-width: 480px)": "2 / 3" }, gridRow: { default: "auto", "@container (max-width: 480px)": "1 / 2" } },
	ruleJoin: { fontSize: font.xs, fontWeight: 600, color: color.faint, textTransform: "uppercase", letterSpacing: "0.04em" },
	samples: { display: "flex", flexDirection: "column", gap: space.xs, margin: 0, padding: 0, borderWidth: 0 },
	sample: {
		display: "grid",
		gridTemplateColumns: "auto minmax(0, 1fr)",
		alignItems: "start",
		columnGap: space.md,
		padding: space.md,
		borderRadius: radius.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: color.line, ":has(:checked)": color.fg },
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		cursor: "pointer",
	},
	sampleText: { display: "flex", flexDirection: "column", minWidth: 0, fontSize: font.sm },
	sampleDetail: { fontSize: font.xs, color: color.muted, overflowWrap: "anywhere" },
	radio: { margin: 0, marginTop: 3, accentColor: color.accent },
	result: { display: "grid", gridTemplateColumns: "minmax(6rem, auto) minmax(0, 1fr)", gap: space.xs, columnGap: space.lg, margin: 0, fontSize: font.sm },
	resultKey: { color: color.muted },
	resultValue: { margin: 0, overflowWrap: "anywhere", fontVariantNumeric: "tabular-nums" },
	output: {
		margin: 0,
		marginTop: space.sm,
		maxHeight: 240,
		overflow: "auto",
		overscrollBehavior: "contain",
		padding: space.md,
		borderRadius: radius.md,
		backgroundColor: color.raised,
		boxShadow: `inset 0 0 0 1px ${color.line}`,
		fontFamily: font.mono,
		fontVariantLigatures: "none",
		fontSize: font.xs,
		lineHeight: 1.5,
		whiteSpace: "pre-wrap",
		overflowWrap: "anywhere",
	},
	summary: {
		cursor: "pointer",
		fontSize: font.sm,
		color: color.muted,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	sr: { position: "absolute", width: 1, height: 1, margin: -1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" },
	container: { containerType: "inline-size", minWidth: 0 },
})

// a step's test is a run of that step: its status is a RunStatus, and absent until it's tested
const testTone = {
	untested: "neutral",
	queued: "neutral",
	running: "info",
	waiting: "warning",
	succeeded: "success",
	failed: "danger",
	stopped: "neutral",
	skipped: "neutral",
	refused: "danger",
} as const
const testWords = {
	untested: "Not tested",
	queued: "Testing…",
	running: "Testing…",
	waiting: "Testing…",
	succeeded: "Tested",
	failed: "Test failed",
	stopped: "Test stopped",
	skipped: "Test skipped",
	refused: "Test refused",
} as const

/**
 * One step's setup, beside the canvas (K-CANVAS). Key it by step id.
 *
 *   StepConfigurator(h, { key: step.id, props: { id, title, app, event, catalog, account, fields, data, test, can: ["test"] },
 *     onEmit: { RequestedAppEvent: ..., RequestedField: ..., RequestedTest: ..., ... } })
 */
export const StepConfigurator = Html.component({
	name: "StepConfigurator",
	props: StepConfiguratorProps,
	model: StepConfiguratorModel,
	message: StepConfiguratorMessage,
	events: StepConfiguratorEvents,
	restore: (model) => ({ ...model, picking: null, pickQuery: "", pickActive: null, renaming: null }),
}).make({
	init: () => ({
		drafts: {},
		sent: [],
		carets: {},
		picking: null,
		pickQuery: "",
		pickActive: null,
		custom: [],
		changing: false,
		renaming: null,
	}),
	subscriptions: ($) => [StepConfiguratorAgent($)],
	update: ($, message: StepConfiguratorMessage) => {
		const p = $.props
		const m = $.model
		const focusSegment = (editor: string, value: string, caret: number) => {
			const at = locate(value, caret)
			const ref = SegmentRef.at(`${editor}:${at.segment}`)
			return [HtmlCommand.focus(ref, silent), HtmlCommand.select(ref, silent, { start: at.offset })] as const
		}
		/** Set an editor's text and ask for it at once. */
		const commitText = (editor: string, text: string, caret: number | null) => {
			const next = fieldValueWith(m, p, editor, text)
			if (next === undefined || !editable(p)) return m
			const step = $.evolve({
				picking: null,
				drafts: { ...m.drafts, [editor]: text },
				sent: [...m.sent.filter((x) => x !== editor), editor],
				carets: caret === null ? m.carets : { ...m.carets, [editor]: caret },
			}).emit(StepConfiguratorEvents.RequestedField({ id: p.id, field: next.field, value: next.value }))
			if (caret === null) return step
			const [focus, select] = focusSegment(editor, text, caret)
			return step.run(focus).run(select)
		}
		/** Change a conditions field's rules and ask for them at once. */
		const setRules = (field: string, change: (c: MapperConditions) => MapperConditions) => {
			const f = fieldOf(p, field)
			if (f === undefined || f.kind !== "conditions" || !editable(p)) return m
			const current = conditionsOf(f.value)
			const withDrafts = {
				...current,
				rules: current.rules.map((r, i) => ({
					...r,
					left: shownOf(m, p, ruleEditor(field, i, "left")),
					right: shownOf(m, p, ruleEditor(field, i, "right")),
				})),
			}
			const prefix = `${field}${RULE}`
			return $.evolve({
				drafts: Object.fromEntries(Object.entries(m.drafts).filter(([k]) => !k.startsWith(prefix))),
				sent: m.sent.filter((k) => !k.startsWith(prefix)),
			}).emit(StepConfiguratorEvents.RequestedField({ id: p.id, field, value: encodeConditions(change(withDrafts)) }))
		}
		const insert = (editor: string, token: string) => {
			if (storedOf(p, editor) === undefined || token === "" || !editable(p)) return m
			const text = shownOf(m, p, editor)
			const at = Math.min(m.carets[editor] ?? text.length, text.length)
			const placed = locate(text, at)
			const { texts, pills } = segmentsOf(text)
			const start = offsetOf(texts, pills, placed.segment) + placed.offset
			const value = text.slice(0, start) + token + text.slice(start)
			return commitText(editor, value, start + token.length)
		}
		switch (message._tag) {
			case "ChoseApp":
				return editable(p) && idle(p) && chosen(p.app, message.value) === undefined
					? $.emit(StepConfiguratorEvents.RequestedApp({ id: p.id, app: message.value }))
					: m
			case "ChoseEvent":
				return editable(p) && idle(p) && chosen(p.event, message.value) === undefined
					? $.emit(StepConfiguratorEvents.RequestedEvent({ id: p.id, event: message.value }))
					: m
			case "PickedStepPicker": {
				const app = p.catalog?.apps.find((a) => a.id === message.app)
				const event = app?.events.find((e) => e.id === message.event)
				if (!editable(p) || !idle(p) || event === undefined || app?.disabled !== undefined || event.disabled !== undefined) return m
				return $.evolve({ changing: false }).emit(StepConfiguratorEvents.RequestedAppEvent({ id: p.id, app: message.app, event: message.event }))
			}
			case "ClickedChange":
				return editable(p) && p.catalog !== undefined ? $.evolve({ changing: true }) : m
			case "RequestedCloseStepPicker":
				return $.evolve({ changing: false })
			case "ChoseAccount":
				return editable(p) && idle(p) && chosen(p.account, message.value) === undefined
					? $.emit(StepConfiguratorEvents.RequestedAccount({ id: p.id, account: message.value }))
					: m
			case "ClickedConnect":
				return editable(p) && idle(p) && p.can.includes("connect") ? $.emit(StepConfiguratorEvents.RequestedConnect({ id: p.id })) : m
			case "ClickedReconnect":
				return editable(p) && idle(p) && p.can.includes("connect") && p.account?.value != null
					? $.emit(StepConfiguratorEvents.RequestedConnect({ id: p.id, account: p.account.value }))
					: m
			case "ClickedRefreshOptions":
				return fieldOf(p, message.field) === undefined ? m : $.emit(StepConfiguratorEvents.RequestedOptions({ id: p.id, field: message.field }))
			case "UpdatedField": {
				const editor = message.field
				if (!editable(p) || storedOf(p, editor) === undefined) return m
				// a segment's text replaces that run in the whole value; without one, the text is the whole value
				let value = message.text
				let caret = message.caret ?? message.text.length
				if (message.segment !== undefined) {
					const { texts, pills } = segmentsOf(shownOf(m, p, editor))
					const segment = Math.min(message.segment, texts.length - 1)
					value = join(texts.map((t, i) => (i === segment ? message.text : t)), pills)
					caret = offsetOf(texts, pills, segment) + (message.caret ?? message.text.length)
				}
				return $.evolve({
					drafts: { ...m.drafts, [editor]: value },
					sent: m.sent.filter((f) => f !== editor),
					carets: { ...m.carets, [editor]: caret },
				})
			}
			case "MovedCaret": {
				if (message.caret === null) return m
				const { texts, pills } = segmentsOf(shownOf(m, p, message.field))
				const caret = message.segment === undefined ? message.caret : offsetOf(texts, pills, message.segment) + message.caret
				return $.evolve({ carets: { ...m.carets, [message.field]: caret } })
			}
			case "PressedSegmentKey": {
				const editor = message.field
				const text = shownOf(m, p, editor)
				const { texts, pills } = segmentsOf(text)
				const i = message.segment
				const collapsed = message.start === message.end
				if (!collapsed) return m
				// Backspace at a run's start, or Delete at its end, takes the pill beside it
				if (message.key === "Backspace" && message.start === 0 && i > 0) {
					const at = offsetOf(texts, pills, i) - pills[i - 1]!.length
					return commitText(editor, join(texts.slice(0, i - 1).concat(texts[i - 1]! + texts[i]!, texts.slice(i + 1)), pills.filter((_, k) => k !== i - 1)), at)
				}
				if (message.key === "Delete" && message.start === texts[i]!.length && i < pills.length) {
					const at = offsetOf(texts, pills, i) + texts[i]!.length
					return commitText(editor, join(texts.slice(0, i).concat(texts[i]! + texts[i + 1]!, texts.slice(i + 2)), pills.filter((_, k) => k !== i)), at)
				}
				// the arrows step over a pill into the next run
				if (message.key === "ArrowLeft" && message.start === 0 && i > 0) {
					const ref = SegmentRef.at(`${editor}:${i - 1}`)
					return $.run(HtmlCommand.focus(ref, silent)).run(HtmlCommand.select(ref, silent, { start: texts[i - 1]!.length }))
				}
				if (message.key === "ArrowRight" && message.start === texts[i]!.length && i < pills.length) {
					const ref = SegmentRef.at(`${editor}:${i + 1}`)
					return $.run(HtmlCommand.focus(ref, silent)).run(HtmlCommand.select(ref, silent, { start: 0 }))
				}
				return m
			}
			case "ClickedRemoveToken": {
				const editor = message.field
				const { texts, pills } = segmentsOf(shownOf(m, p, editor))
				const i = message.index
				if (i < 0 || i >= pills.length) return m
				const at = offsetOf(texts, pills, i) + texts[i]!.length
				return commitText(editor, join(texts.slice(0, i).concat(texts[i]! + texts[i + 1]!, texts.slice(i + 2)), pills.filter((_, k) => k !== i)), at)
			}
			case "CommittedField": {
				const editor = message.field
				if (!editable(p) || !live(m, p, editor) || m.sent.includes(editor)) return m
				const next = fieldValueWith(m, p, editor, m.drafts[editor] ?? "")
				if (next === undefined) return m
				return $.evolve({ sent: [...m.sent, editor] }).emit(
					StepConfiguratorEvents.RequestedField({ id: p.id, field: next.field, value: next.value }),
				)
			}
			case "SetField": {
				const f = fieldOf(p, message.field)
				if (f === undefined || !editable(p)) return m
				return $.evolve({
					drafts: f.kind === "text" || f.kind === "long" ? { ...m.drafts, [message.field]: message.value } : withoutKey(m.drafts, message.field),
					sent: [...m.sent.filter((x) => x !== message.field), message.field],
				}).emit(StepConfiguratorEvents.RequestedField({ id: p.id, field: message.field, value: message.value }))
			}
			case "InsertedData":
				return insert(message.field, message.token)
			case "ToggledDataPicker":
				if (message.open) {
					return m.picking === message.field
						? m
						: $.evolve({ picking: message.field, pickQuery: "", pickActive: null }).run(HtmlCommand.focus(DataSearchRef, silent))
				}
				return m.picking === message.field ? $.evolve({ picking: null }) : m
			case "UpdatedDataQuery":
				return $.evolve({ pickQuery: message.query, pickActive: null })
			case "HoveredData":
				return $.evolve({ pickActive: message.token })
			case "PressedDataKey": {
				const all = dataOptions(m, p)
				const active = dataActive(m, p)
				if (message.key === "Enter") return m.picking === null || active === undefined ? m : insert(m.picking, active)
				if (all.length === 0) return m
				const at = Math.max(0, all.findIndex((t) => t === active))
				const next = all[(at + (message.key === "ArrowUp" ? -1 : 1) + all.length) % all.length]!
				return $.evolve({ pickActive: next }).run(HtmlCommand.scrollIntoView(DataOptionRef.at(next), silent, { block: "nearest" }))
			}
			case "ClickedCustom": {
				const f = fieldOf(p, message.field)
				if (f === undefined || !editable(p)) return m
				const custom = message.custom ? [...m.custom.filter((x) => x !== f.id), f.id] : m.custom.filter((x) => x !== f.id)
				// leaving a custom value: its pills don't fit a list, so the field starts empty
				return !message.custom && f.value.includes("{{")
					? $.evolve({ custom, drafts: withoutKey(m.drafts, f.id) }).emit(StepConfiguratorEvents.RequestedField({ id: p.id, field: f.id, value: "" }))
					: $.evolve({ custom })
			}
			case "ChoseMatch":
				return setRules(message.field, (c) => ({ ...c, match: message.match }))
			case "ChoseOperator":
				return setRules(message.field, (c) => ({
					...c,
					rules: c.rules.map((r, i) => {
						if (i !== message.index) return r
						const unary = fieldOf(p, message.field)?.operators?.find((o) => o.value === message.op)?.unary === true
						return { ...r, op: message.op, right: unary ? "" : r.right }
					}),
				}))
			case "ClickedAddRule":
				return setRules(message.field, (c) => ({ ...c, rules: [...c.rules, { left: "", op: "", right: "" }] }))
			case "ClickedRemoveRule":
				return setRules(message.field, (c) => {
					const rules = c.rules.filter((_, i) => i !== message.index)
					return { ...c, rules: rules.length === 0 ? [{ left: "", op: "", right: "" }] : rules }
				})
			case "ChoseSample":
				return editable(p) && p.test?.samples?.options.some((o) => o.id === message.sample) === true
					? $.emit(StepConfiguratorEvents.RequestedSample({ id: p.id, sample: message.sample }))
					: m
			case "ClickedRename":
				return editable(p) && p.can.includes("rename")
					? $.evolve({ renaming: p.title }).run(HtmlCommand.focus(NameRef, silent)).run(HtmlCommand.select(NameRef, silent, { start: 0, end: p.title.length }))
					: m
			case "UpdatedName":
				return m.renaming === null ? m : $.evolve({ renaming: message.name })
			case "PressedNameKey":
				if (message.key === "Escape") return $.evolve({ renaming: null })
				return message.key === "Enter" ? commitName() : m
			case "CommittedName":
				return commitName()
			case "ClickedTest":
				return canTest(m, p) ? $.emit(StepConfiguratorEvents.RequestedTest({ id: p.id })) : m
		}
		function commitName() {
			const name = (m.renaming ?? "").trim()
			if (m.renaming === null) return m
			return name === "" || name === p.title
				? $.evolve({ renaming: null })
				: $.evolve({ renaming: null }).emit(StepConfiguratorEvents.RequestedRename({ id: p.id, title: name }))
		}
	},
	view: (h, model) => {
		const p = h.props
		const base = `step-${p.id}`.replaceAll(/[^a-zA-Z0-9_-]/gu, "-")
		const busy = !idle(p)
		const allTokens = tokens(p)
		const lacking = missing(model, p)
		const brokenFields = broken(model, p)
		type Msg = StepConfiguratorMessage

		const select = (name: string, label: string, choice: MapperChoice, message: (value: string) => Msg) => {
			const current = choice.options.find((o) => o.value === choice.value)
			return h.label.attrs(sx(fieldStyles.label)).children(
				h.span.attrs(sx(styles.labelText)).children(choice.label ?? label),
				h.select
					.attrs({ name: `${base}-${name}`, ...sx(fieldStyles.input) })
					.disabled(busy)
					.value(choice.value ?? "")
					.on("change", ({ value }) => message(value))
					.children(
						choice.value === null &&
							h.option.key("").attrs({ value: "", disabled: "", selected: "" }).children(choice.placeholder ?? `Choose ${label.toLowerCase()}…`),
						...choice.options.map((o) =>
							h.option
								.key(o.value)
								.attrs({ value: o.value })
								.disabled(o.disabled !== undefined)
								.children([o.label, o.note, o.disabled].filter((t) => t !== undefined).join(" · ")),
						),
					),
				current?.description !== undefined && h.span.attrs(sx(fieldStyles.hint)).children(current.description),
			)
		}

		/** The data list for one editor, in a popover beside its "Insert data" button. */
		const dataPicker = (editor: string, label: string) => {
			const id = `${base}-data-${editor.replaceAll(/[^a-zA-Z0-9_-]/gu, "-")}`
			const open = model.picking === editor
			const groups = open ? dataGroups(model, p) : []
			const active = open ? dataActive(model, p) : undefined
			const optionId = (token: string) => `${id}-${token.replaceAll(/[^a-zA-Z0-9_-]/gu, "-")}`
			return [
				h.button
					.key(`insert-${editor}`)
					.attrs({
						type: "button",
						popovertarget: id,
						"aria-label": `Insert data into ${label}`,
						"aria-expanded": open ? "true" : "false",
						...sx(styles.insert),
					})
					.children(h.span.attrs({ "aria-hidden": "true", ...sx(styles.insertIcon) }).children("{ }"), "Insert data"),
				Popover(h, {
					id,
					open,
					label: `Data for ${label}`,
					placement: "bottom-end",
					style: styles.dataPop,
					onToggle: (next) => StepConfiguratorMessage.ToggledDataPicker({ field: editor, open: next }),
					children: open
						? [
								h.input
									.ref(DataSearchRef)
									.attrs({
										type: "search",
										role: "combobox",
										autocomplete: "off",
										"aria-label": "Search data from earlier steps",
										"aria-expanded": "true",
										"aria-controls": `${id}-list`,
										"aria-activedescendant": active === undefined ? undefined : optionId(active),
										placeholder: "Search earlier steps",
										...sx(styles.dataSearch),
									})
									.value(model.pickQuery)
									.on("input", ({ value }) => StepConfiguratorMessage.UpdatedDataQuery({ query: value }))
									.on(
										"keydown",
										({ key, composing }) =>
											!composing && (key === "ArrowDown" || key === "ArrowUp" || key === "Enter")
												? StepConfiguratorMessage.PressedDataKey({ key })
												: undefined,
										{ preventDefault: true },
									),
								groups.length === 0
									? h.p.attrs(sx(styles.dataEmpty)).children(
											(p.data ?? []).length === 0
												? "No earlier step has data yet. Test the steps before this one to see what they return."
												: `Nothing matches “${model.pickQuery.trim()}”.`,
										)
									: h.ul.attrs({ id: `${id}-list`, role: "listbox", "aria-label": "Data", ...sx(styles.dataList) }).children(
											...groups.map((g) =>
												h.li.key(g.step.step).attrs({ role: "presentation" }).children(
													h.ul.attrs({ role: "group", "aria-labelledby": `${id}-${g.step.step}`, ...sx(styles.dataGroup) }).children(
														h.li.key("head").attrs({ id: `${id}-${g.step.step}`, role: "presentation", ...sx(styles.dataHead) }).children(
															AgentAvatar(h, { id: g.step.app ?? g.step.step, name: g.step.app ?? g.step.label, picture: g.step.picture }, "sm"),
															g.step.label,
														),
														...g.fields.map((f) => {
															const token = tokenOf(g.step.step, f.path)
															return h.li
																.key(token)
																.ref(DataOptionRef.at(token))
																.attrs({
																	id: optionId(token),
																	role: "option",
																	"aria-selected": active === token ? "true" : "false",
																	...sx(styles.dataOption, active === token && styles.dataOptionActive),
																})
																.on("pointermove", () => (active === token ? undefined : StepConfiguratorMessage.HoveredData({ token })))
																.on("click", StepConfiguratorMessage.InsertedData({ field: editor, token }))
																.children(
																	h.span.attrs(sx(styles.dataText)).children(
																		h.span.attrs(sx(styles.dataLabel)).children(f.label),
																		h.span.attrs(sx(styles.dataSample)).children(f.sample === undefined ? "No sample yet" : f.sample),
																	),
																	f.type !== undefined && h.span.attrs(sx(styles.dataType)).children(typeWords[f.type]),
																)
														}),
													),
												),
											),
										),
							]
						: [],
				}),
			]
		}

		/** Text runs and pills, typed as one field. */
		const pillEditor = (editor: string, label: string, options: {
			readonly long: boolean
			readonly invalid: boolean
			readonly placeholder?: string | undefined
			readonly described?: string | undefined
			readonly labelledBy: string
		}) => {
			const value = shownOf(model, p, editor)
			const { texts, pills } = segmentsOf(value)
			return h.div
				.key(`editor-${editor}`)
				.attrs({
					role: "group",
					"aria-labelledby": options.labelledBy,
					"aria-describedby": options.described,
					...sx(styles.editor, options.long && styles.editorLong, options.invalid && styles.editorInvalid),
				})
				.children(
					...texts.flatMap((text, i) => {
						const last = i === texts.length - 1
						const pill = pills[i]
						const info = pill === undefined ? undefined : tokenInfo(p, pill)
						const stepNumber = info?.step.label.match(/^([\w.]+)\./u)?.[1]
						return [
							h.textarea
								.key(`seg-${i}`)
								.ref(SegmentRef.at(`${editor}:${i}`))
								.attrs({
									rows: "1",
									"aria-label": texts.length === 1 ? label : `${label}, text ${i + 1} of ${texts.length}`,
									"aria-invalid": options.invalid ? "true" : undefined,
									placeholder: texts.length === 1 && last ? options.placeholder : undefined,
									...sx(styles.segment, last && styles.segmentLast),
								})
								.value(text)
								.onMount(ShowText({ value: text }))
								.on("input", ({ value: next, selectionStart }) =>
									StepConfiguratorMessage.UpdatedField({ field: editor, text: next, caret: selectionStart, segment: i }),
								)
								.on("selectionchange", ({ selectionStart }) =>
									StepConfiguratorMessage.MovedCaret({ field: editor, caret: selectionStart, segment: i }),
								)
								.on(
									"keydown",
									({ key, selectionStart, selectionEnd, composing }) =>
										!composing &&
										selectionStart !== null &&
										((key === "Backspace" && selectionStart === 0 && i > 0) ||
											(key === "Delete" && selectionStart === text.length && i < pills.length) ||
											(key === "ArrowLeft" && selectionStart === 0 && i > 0) ||
											(key === "ArrowRight" && selectionStart === text.length && i < pills.length) ||
											(key === "Enter" && !options.long))
											? key === "Enter"
												? StepConfiguratorMessage.CommittedField({ field: editor })
												: StepConfiguratorMessage.PressedSegmentKey({
														field: editor,
														segment: i,
														key,
														start: selectionStart,
														end: selectionEnd ?? selectionStart,
													})
											: undefined,
									{ preventDefault: true },
								)
								.on("change", () => StepConfiguratorMessage.CommittedField({ field: editor })),
							pill !== undefined &&
								h.span
									.key(`pill-${i}`)
									.attrs({
										title:
											info === undefined
												? "This data is no longer available: its step was removed or moved after this one."
												: `${info.step.label} › ${info.field.label}${info.field.type === undefined ? "" : ` (${typeWords[info.field.type]})`}${info.field.sample === undefined ? "" : `\nSample: ${info.field.sample}`}`,
										...sx(styles.pill, info === undefined && styles.pillBroken),
									})
									.children(
										h.span.attrs({ "aria-hidden": "true", ...sx(styles.pillStep) }).children(info === undefined ? "!" : (stepNumber ?? "·")),
										h.span.attrs(sx(styles.pillLabel)).children(info === undefined ? "Missing data" : info.field.label),
										info?.field.sample !== undefined && h.span.attrs({ "aria-hidden": "true", ...sx(styles.pillSample) }).children(info.field.sample),
										h.button
											.attrs({
												type: "button",
												"aria-label": `Remove ${info === undefined ? "missing data" : `${info.field.label} from ${info.step.label}`}`,
												...sx(styles.pillRemove),
											})
											.on("click", StepConfiguratorMessage.ClickedRemoveToken({ field: editor, index: i }))
											.children(h.span.attrs({ "aria-hidden": "true" }).children("×")),
									),
						]
					}),
				)
		}

		const typeProblem = (f: MapperField, value: string) => {
			if (f.type === undefined) return undefined
			for (const t of value.matchAll(TOKEN)) {
				const info = tokenInfo(p, t[0])
				if (info !== undefined && !fits(f.type, info.field.type)) {
					return `${info.field.label} is ${typeWords[info.field.type ?? "text"].toLowerCase()}; ${f.label} expects ${typeWords[f.type].toLowerCase()}. It's converted when the step runs.`
				}
			}
			return undefined
		}

		const fieldView = (f: MapperField) => {
			const id = `${base}-field-${f.id}`
			const labelId = `${id}-label`
			const value = f.kind === "conditions" ? f.value : shownOf(model, p, f.id)
			const isBroken = brokenFields.some((b) => b.id === f.id)
			const typeHint = f.kind === "text" || f.kind === "long" || isCustom(model, f) ? typeProblem(f, value) : undefined
			const described = [
				f.hint !== undefined && `${id}-hint`,
				(f.error !== undefined || isBroken) && `${id}-error`,
				typeHint !== undefined && `${id}-type`,
			]
				.filter((x) => x !== false)
				.join(" ")
			const label = h.span
				.attrs({ id: labelId, ...sx(styles.labelText) })
				.children(
					f.label,
					f.required === true && h.span.attrs({ "aria-hidden": "true", ...sx(styles.required) }).children("*"),
					f.required === true && h.span.attrs(sx(styles.sr)).children(" (required)"),
				)
			const errorView =
				(f.error !== undefined || isBroken) &&
				h.p
					.key("error")
					.attrs({ id: `${id}-error`, ...sx(styles.error) })
					.children(f.error ?? "Some of this data is no longer available. Remove it, or choose data from an earlier step.")
			const hintView = f.hint !== undefined && h.span.key("hint").attrs({ id: `${id}-hint`, ...sx(fieldStyles.hint) }).children(f.hint)
			const canMap = f.mappable === true && allTokens.length > 0
			const custom = isCustom(model, f)
			const customToggle =
				canMap &&
				h.button
					.key("custom")
					.attrs({ type: "button", ...sx(styles.linkButton) })
					.on("click", StepConfiguratorMessage.ClickedCustom({ field: f.id, custom: !custom }))
					.children(custom ? "Choose from list" : "Use custom value")
			const preview =
				(f.kind === "text" || f.kind === "long" || custom) &&
				value.includes("{{") &&
				// a lone pill already shows its sample; text around pills, or several, read better resolved
				(segmentsOf(value).pills.length > 1 || segmentsOf(value).texts.some((t) => t.trim() !== "")) &&
				h.p
					.key("preview")
					.attrs(sx(styles.preview))
					.children("Sample: ", h.span.attrs(sx(styles.previewValue)).children(clip(resolved(p, value), 200)))

			if (f.kind === "conditions") {
				const conditions = conditionsOf(f.value)
				const operators = f.operators ?? []
				return h.div.key(f.id).attrs(sx(fieldStyles.label, styles.container)).children(
					h.div.attrs(sx(styles.labelRow)).children(label),
					h.div.attrs({ role: "group", "aria-labelledby": labelId, ...sx(styles.rules) }).children(
						h.div.key("match").attrs(sx(styles.matchRow)).children(
							"Continue only if",
							h.select
								.attrs({ "aria-label": "Which conditions must be true", ...sx(fieldStyles.input, styles.matchSelect) })
								.value(conditions.match)
								.on("change", ({ value: next }) => StepConfiguratorMessage.ChoseMatch({ field: f.id, match: next === "any" ? "any" : "all" }))
								.children(h.option.attrs({ value: "all" }).children("all"), h.option.attrs({ value: "any" }).children("any")),
							"of these are true",
						),
						...conditions.rules.flatMap((rule, i) => {
							const unary = operators.find((o) => o.value === rule.op)?.unary === true
							const n = `condition ${i + 1}`
							return [
								i > 0 && h.span.key(`join-${i}`).attrs(sx(styles.ruleJoin)).children(conditions.match === "all" ? "and" : "or"),
								h.div.key(`rule-${i}`).attrs({ role: "group", "aria-label": `Condition ${i + 1}`, ...sx(styles.rule) }).children(
									h.div.attrs(sx(styles.ruleCell)).children(
										pillEditor(ruleEditor(f.id, i, "left"), `Data to check, ${n}`, { long: false, invalid: false, placeholder: "Insert data", labelledBy: labelId }),
										allTokens.length > 0 && h.div.attrs(sx(styles.tools)).children(...dataPicker(ruleEditor(f.id, i, "left"), `data to check, ${n}`)),
									),
									h.select
										.attrs({ "aria-label": `Comparison, ${n}`, ...sx(fieldStyles.input, styles.ruleCell) })
										.value(rule.op)
										.on("change", ({ value: next }) => StepConfiguratorMessage.ChoseOperator({ field: f.id, index: i, op: next }))
										.children(
											rule.op === "" && h.option.key("").attrs({ value: "", disabled: "", selected: "" }).children("Choose…"),
											...operators.map((o) => h.option.key(o.value).attrs({ value: o.value }).children(o.label)),
										),
									unary
										? h.span.attrs(sx(styles.ruleCell))
										: h.div.attrs(sx(styles.ruleCell)).children(
												pillEditor(ruleEditor(f.id, i, "right"), `Value, ${n}`, { long: false, invalid: false, placeholder: "Type a value", labelledBy: labelId }),
											),
									h.button
										.attrs({ type: "button", "aria-label": `Remove ${n}`, ...sx(styles.pillRemove, styles.ruleRemove) })
										.disabled(conditions.rules.length === 1 && rule.left === "" && rule.op === "" && rule.right === "")
										.on("click", StepConfiguratorMessage.ClickedRemoveRule({ field: f.id, index: i }))
										.children(h.span.attrs({ "aria-hidden": "true" }).children("×")),
								),
							]
						}),
						h.div.key("add").children(
							Button(h, { size: "sm", emphasis: "ghost" }).on("click", StepConfiguratorMessage.ClickedAddRule({ field: f.id })).children(
								conditions.match === "all" ? "+ And" : "+ Or",
							),
						),
					),
					hintView,
					errorView,
				)
			}

			if (f.kind === "boolean" && !custom) {
				return h.div.key(f.id).attrs(sx(fieldStyles.label)).children(
					h.div.attrs(sx(styles.labelRow)).children(
						h.label.attrs(sx(styles.check)).children(
							h.input
								.attrs({ type: "checkbox", "aria-describedby": described === "" ? undefined : described, ...sx(styles.box) })
								.checked(f.value === "true")
								.on("change", ({ checked }) => StepConfiguratorMessage.SetField({ field: f.id, value: String(checked) })),
							label,
						),
						customToggle,
					),
					hintView,
					errorView,
				)
			}

			const control =
				f.kind === "select" && !custom
					? h.select
							.key("select")
							.attrs({
								id,
								"aria-labelledby": labelId,
								required: f.required === true ? "" : undefined,
								"aria-invalid": f.error === undefined ? undefined : "true",
								"aria-describedby": described === "" ? undefined : described,
								"aria-busy": f.optionsStatus === "loading" ? "true" : undefined,
								...sx(fieldStyles.input),
							})
							.disabled(f.optionsStatus === "loading")
							.value(f.value)
							.on("change", ({ value: next }) => StepConfiguratorMessage.SetField({ field: f.id, value: next }))
							.children(
								f.value === "" &&
									h.option
										.key("")
										// selected as well: a select whose only option is disabled shows blank without it
										.attrs({ value: "", disabled: "", selected: "" })
										.children(f.optionsStatus === "loading" ? "Loading choices…" : (f.placeholder ?? "Choose…")),
								f.value !== "" &&
									!(f.options ?? []).some((o) => o.value === f.value) &&
									h.option.key("current").attrs({ value: f.value }).children(f.value),
								...(f.options ?? []).map((o) =>
									h.option
										.key(o.value)
										.attrs({ value: o.value })
										.disabled(o.disabled !== undefined)
										.children(o.disabled === undefined ? o.label : `${o.label} · ${o.disabled}`),
								),
							)
					: pillEditor(f.id, f.label, {
							long: f.kind === "long",
							invalid: f.error !== undefined || isBroken,
							placeholder: f.placeholder,
							described: described === "" ? undefined : described,
							labelledBy: labelId,
						})

			return h.div.key(f.id).attrs(sx(fieldStyles.label)).children(
				h.div.attrs(sx(styles.labelRow)).children(
					label,
					h.div.attrs(sx(styles.tools)).children(
						customToggle,
						f.kind === "select" &&
							!custom &&
							f.optionsStatus === "error" &&
							h.button
								.attrs({ type: "button", ...sx(styles.linkButton) })
								.on("click", StepConfiguratorMessage.ClickedRefreshOptions({ field: f.id }))
								.children("Load again"),
						(f.kind === "text" || f.kind === "long" || custom) && allTokens.length > 0 && dataPicker(f.id, f.label),
					),
				),
				control,
				f.kind === "select" && !custom && f.optionsStatus === "error" && h.p.key("options").attrs(sx(styles.error)).children("Couldn’t load the choices."),
				preview,
				typeHint !== undefined && h.p.key("type").attrs({ id: `${id}-type`, ...sx(styles.warn) }).children(typeHint),
				hintView,
				errorView,
			)
		}

		const configured = setupDone(p)
		const stepMark = (n: number, done: boolean) =>
			h.span
				.attrs({ "aria-hidden": "true", ...sx(styles.step, done && styles.stepDone) })
				.children(done ? "✓" : String(n))

		const catalog = p.catalog
		const catalogApp = catalog?.apps.find((a) => a.id === p.app.value)
		const catalogEvent = catalogApp?.events.find((e) => e.id === p.event?.value)
		const choosing = catalog !== undefined && (model.changing || catalogApp === undefined || catalogEvent === undefined) && editable(p)
		const account = p.account
		const test = p.test

		return h.section.attrs({ "aria-labelledby": `${base}-title`, ...sx(styles.wrap) }).children(
			h.div.key("title").attrs(sx(styles.titleRow)).children(
				model.renaming === null
					? h.h3.attrs({ id: `${base}-title`, ...sx(styles.h) }).children(p.title)
					: h.input
							.ref(NameRef)
							.attrs({ id: `${base}-title`, "aria-label": "Step name", ...sx(fieldStyles.input, styles.nameInput) })
							.value(model.renaming)
							.on("input", ({ value }) => StepConfiguratorMessage.UpdatedName({ name: value }))
							.on("keydown", ({ key }) => (key === "Enter" || key === "Escape" ? StepConfiguratorMessage.PressedNameKey({ key }) : undefined), {
								preventDefault: true,
							})
							.on("blur", () => StepConfiguratorMessage.CommittedName()),
				model.renaming === null &&
					p.can.includes("rename") &&
					editable(p) &&
					Button(h, { size: "sm", emphasis: "ghost" }).on("click", StepConfiguratorMessage.ClickedRename()).children("Rename"),
			),
			p.readOnly !== undefined && h.div.key("readonly").children(NoticeView(h, p.readOnly)),
			refusalOf(p.outcome) !== null && h.div.key("refusal").children(NoticeView(h, { tone: "danger", text: refusalOf(p.outcome) ?? "" })),
			h.fieldset.key("setup").attrs(sx(styles.group, styles.container)).disabled(!editable(p)).children(
				h.legend.attrs(sx(styles.legend)).children(stepMark(1, configured), "Setup"),
				catalog === undefined
					? [
							select("app", "App", p.app, (value) => StepConfiguratorMessage.ChoseApp({ value })),
							p.event !== undefined && select("event", "Event", p.event, (value) => StepConfiguratorMessage.ChoseEvent({ value })),
						]
					: choosing
						? h.div.key("picker").attrs(sx(styles.pickerBox)).children(
								StepPicker(h, {
									key: "catalog",
									props: {
										apps: catalog.apps,
										for: catalog.for,
										...(catalog.recent === undefined ? {} : { recent: catalog.recent }),
										agentId: `${p.agentId ?? `step:${p.id}`}:picker`,
										label: catalog.for === "trigger" ? "Search triggers" : "Search apps",
										autoFocus: model.changing || p.autoFocus === true,
									},
									onEmit: {
										Picked: ({ app, event }) => StepConfiguratorMessage.PickedStepPicker({ app, event }),
										RequestedClose: () => StepConfiguratorMessage.RequestedCloseStepPicker(),
									},
								}),
								model.changing &&
									catalogEvent !== undefined &&
									h.div.children(
										Button(h, { size: "sm", emphasis: "ghost" }).on("click", StepConfiguratorMessage.RequestedCloseStepPicker()).children(
											`Keep ${catalogEvent.label}`,
										),
									),
							)
						: catalogApp !== undefined &&
							catalogEvent !== undefined &&
							h.div.key("chosen").attrs(sx(styles.chosen)).children(
								AgentAvatar(h, { id: catalogApp.id, name: catalogApp.name, picture: catalogApp.picture }, "md"),
								h.span.attrs(sx(styles.chosenText)).children(
									h.span.attrs(sx(styles.chosenApp)).children(catalogApp.name),
									h.span.attrs(sx(styles.chosenEvent)).children(catalogEvent.label),
								),
								p.can.includes("change") &&
									editable(p) &&
									Button(h, { size: "sm" })
										.attrs({ "aria-label": `Change ${catalogApp.name}: ${catalogEvent.label}` })
										.disabled(busy)
										.on("click", StepConfiguratorMessage.ClickedChange())
										.children("Change"),
							),
				account !== undefined &&
					!choosing &&
					h.div.key("account").attrs(sx(fieldStyles.label)).children(
						// with no account to choose there's nothing to select: the label, why, and Connect below
						account.options.length === 0
							? h.div.attrs(sx(fieldStyles.label)).children(
									h.span.attrs(sx(styles.labelText)).children(account.label ?? "Account"),
									h.span.attrs(sx(fieldStyles.hint)).children(account.placeholder ?? "No accounts yet. Connect one to use this step."),
								)
							: select("account", "Account", account, (value) => StepConfiguratorMessage.ChoseAccount({ value })),
						account.reconnect !== undefined &&
							h.div.attrs(sx(styles.reconnect)).children(
								NoticeView(h, { tone: "warning", text: account.reconnect }),
								p.can.includes("connect") &&
									Button(h, { size: "sm", tone: "primary" })
										.disabled(busy)
										.on("click", StepConfiguratorMessage.ClickedReconnect())
										.children(pendingOf(p.outcome) === "connect" ? "Reconnecting…" : "Reconnect"),
							),
						p.can.includes("connect") &&
							account.reconnect === undefined &&
							h.div.children(
								Button(h, { size: "sm", emphasis: account.options.length === 0 ? "solid" : "ghost", tone: "primary" })
									.disabled(busy)
									.on("click", StepConfiguratorMessage.ClickedConnect())
									.children(
										pendingOf(p.outcome) === "connect"
											? "Connecting…"
											: (account.connectLabel ?? (account.options.length === 0 ? "Connect an account" : "Connect another account")),
									),
							),
					),
			),
			configured &&
				!choosing &&
				(p.fields ?? []).length > 0 &&
				h.fieldset
					.key("fields")
					.attrs(sx(styles.group, styles.container))
					.disabled(!editable(p))
					.children(
						h.legend.attrs(sx(styles.legend)).children(stepMark(2, lacking.length === 0 && brokenFields.length === 0), "Fields"),
						...(p.fields ?? []).map(fieldView),
					),
			configured &&
				!choosing &&
				test !== undefined &&
				h.fieldset.key("test").attrs(sx(styles.group, styles.container)).disabled(!editable(p)).children(
					h.legend.attrs(sx(styles.legend)).children(stepMark(3, test.status === "succeeded" && test.stale !== true), "Test"),
					h.div
						.attrs(sx(styles.row))
						.children(
							StatusBadge(h, {
								tone: test.stale === true && test.status === "succeeded" ? "warning" : testTone[test.status ?? "untested"],
								label: test.stale === true && test.status === "succeeded" ? "Changed since test" : testWords[test.status ?? "untested"],
							}),
							p.can.includes("test") &&
								Button(h, { size: "sm", tone: "primary", emphasis: test.status === "succeeded" && test.stale !== true ? "outline" : "solid" })
									.attrs({ "aria-describedby": test.note === undefined ? undefined : `${base}-test-note` })
									.disabled(!canTest(model, p))
									.on("click", StepConfiguratorMessage.ClickedTest())
									.children(
										test.status === "running" || test.status === "queued" || pendingOf(p.outcome) === "test"
											? "Testing…"
											: test.samples !== undefined
												? test.status === undefined
													? "Find records"
													: "Find new records"
												: test.status === undefined
													? "Test step"
													: "Test again",
									),
						),
					lacking.length > 0 && h.p.attrs(sx(styles.note)).children(`Fill in ${lacking.map((f) => f.label).join(", ")} to test.`),
					lacking.length === 0 &&
						brokenFields.length > 0 &&
						h.p.attrs(sx(styles.note)).children(`Fix the missing data in ${brokenFields.map((f) => f.label).join(", ")} to test.`),
					test.note !== undefined && h.p.attrs({ id: `${base}-test-note`, ...sx(styles.note) }).children(test.note),
					h.div
						.attrs({ role: "status", "aria-live": "polite" })
						.children(
							(test.status === "failed" || test.status === "refused") &&
								test.error !== undefined &&
								NoticeView(h, { tone: "danger", text: test.error }),
						),
					test.samples !== undefined &&
						test.samples.options.length > 0 &&
						h.fieldset.key("samples").attrs(sx(styles.samples)).children(
							h.legend.attrs(sx(styles.note)).children("Choose the record later steps use as their sample"),
							...test.samples.options.map((o) =>
								h.label.key(o.id).attrs(sx(styles.sample)).children(
									h.input
										.attrs({ type: "radio", name: `${base}-sample`, value: o.id, ...sx(styles.radio) })
										.checked(test.samples?.value === o.id)
										.on("change", () => StepConfiguratorMessage.ChoseSample({ sample: o.id })),
									h.span.attrs(sx(styles.sampleText)).children(
										o.label,
										o.detail !== undefined && h.span.attrs(sx(styles.sampleDetail)).children(o.detail),
									),
								),
							),
						),
					(test.fields ?? []).length > 0 &&
						h.dl.key("fields").attrs({ "aria-label": "What the test returned", ...sx(styles.result) }).children(
							...(test.fields ?? []).flatMap((r, i) => [
								h.dt.key(`k${i}`).attrs(sx(styles.resultKey)).children(r.label),
								h.dd.key(`v${i}`).attrs(sx(styles.resultValue)).children(r.value),
							]),
						),
					test.output !== undefined &&
						h.details
							.key("output")
							.children(h.summary.attrs(sx(styles.summary)).children((test.fields ?? []).length > 0 ? "Raw output" : "Output"), h.pre.attrs({ dir: "ltr", ...sx(styles.output) }).children(test.output)),
				),
		)
	},
})
