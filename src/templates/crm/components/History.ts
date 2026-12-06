import { UiSchema } from "effect/ui"
import { Html, HtmlKeyboard } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../Button.ts"
import { Input, Textarea } from "../../../FormControls.ts"
import { Kbd } from "../../../Kbd.ts"
import { SegmentedControl } from "../../../SegmentedControl.ts"
import { sx } from "../../../Sx.ts"
import { color, corner, font, motion, space, stroke } from "../../../tokens.stylex.ts"
import { formatCount } from "../../../domain/Format.ts"
import { Activity, type ActivityEntry } from "../../../Activity.ts"
import { NewTouch, stageLabel, Touch } from "../domain/Crm.ts"
import { emailHref } from "../routes.ts"
import { localeOf, localeSource } from "../../../Locale.ts"

// The memory of a relationship: every email, call, meeting, note and stage change, newest first,
// grouped by day in the kit's Activity, with a filter by kind. `LogTouch` sits above it and records
// the next one.

const narrow = "@container (max-width: 520px)"

const styles = stylex.create({
	root: { containerType: "inline-size", display: "grid", gap: space.lg, minWidth: 0 },
	filters: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
	total: { color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	// the log form
	composer: { display: "grid", gap: space.md, padding: space.lg, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card,
		backgroundColor: color.panel },
	composerRow: { display: "flex", alignItems: "end", gap: space.md, flexWrap: { default: "nowrap", [narrow]: "wrap" } },
	grow: { flexGrow: 1, minWidth: 0 },
	minutes: { width: "7rem", flexShrink: 0 },
	composerActions: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
	hint: { color: color.faint, fontSize: font.xs, display: { default: "inline-flex", "@media (pointer: coarse)": "none" }, alignItems: "center", gap: space.xs },
	body2: { resize: "vertical", minBlockSize: 72, transitionProperty: "min-block-size", transitionDuration: motion.fast, transitionTimingFunction: motion.ease },
})

const Filter = Schema.Literals(["all", "email", "call", "meeting", "note"])
type Filter = typeof Filter.Type

const HistoryMessage = UiSchema.TaggedEnum({ PickedFilter: { filter: Schema.String } })

const minutes = (touch: Touch) => (touch.minutes === undefined ? "" : ` · ${touch.minutes} min`)

/** A touch as an Activity entry: "Jordan Ellis logged a call · 25 min", its subject and notes under it. */
const entry = (touch: Touch, names: Readonly<Record<string, string>>, deals: Readonly<Record<string, string>> | undefined): ActivityEntry => {
	const teammate = { id: touch.actor, name: names[touch.actor] ?? "Someone", kind: "person" as const }
	const contactId = touch.people.find((id) => names[id] !== undefined)
	const contact = contactId === undefined ? undefined : names[contactId]
	const deal = deals !== undefined && touch.deal !== null ? deals[touch.deal] : undefined
	const [actor, action] = touch.kind === "email"
		? touch.direction === "in"
			? [{ id: contactId ?? "contact", name: contact ?? "A contact", kind: "person" as const }, "emailed"]
			: [teammate, contact === undefined ? "sent an email" : `emailed ${contact}`]
		: touch.kind === "call" ? [teammate, `logged a call${minutes(touch)}`]
			: touch.kind === "meeting" ? [teammate, `logged a meeting${minutes(touch)}`]
				: touch.kind === "note" ? [teammate, "added a note"]
					: [teammate, `moved it from ${stageLabel(touch.from ?? "")} to ${stageLabel(touch.to ?? "")}`]
	const detail = [touch.kind === "stage" ? "" : touch.subject, touch.body, deal ?? ""].filter((part) => part !== "").join(" · ")
	return {
		id: touch.id, actor, action, at: touch.at,
		...(detail === "" ? {} : { detail }),
		...(touch.kind === "email" ? { href: emailHref(touch.id) } : {}),
	}
}

export const History = Html.component({
	name: "History",
	props: Schema.Struct({
		label: Schema.String,
		/** newest first */
		touches: Schema.Array(Touch),
		now: Schema.String,
		/** names of teammates and contacts, by id */
		names: Schema.Record(Schema.String, Schema.String),
		/** the deal each entry belongs to, by id, when the history spans several deals */
		deals: Schema.optional(Schema.Record(Schema.String, Schema.String)),
	}),
	model: Schema.Struct({ filter: Filter }),
	message: HistoryMessage,
	reads: { locale: localeSource },
}).make({
	init: () => ({ filter: "all" }),
	update: {
		PickedFilter: ($, { filter }) => $.evolve({ filter: Schema.is(Filter)(filter) ? filter : "all" }),
	},
	view: (h, { filter }) => {
		const { touches, now, names, deals, label } = h.props
		const matching = filter === "all" ? touches : touches.filter((t) => t.kind === filter)
		const emails = touches.filter((t) => t.kind === "email").length
		return h.div.attrs(sx(styles.root)).children(
			h.div.attrs(sx(styles.filters)).children(
				SegmentedControl(h, {
					label: "Show", size: "sm", value: filter,
					options: [
						{ value: "all", label: "All" },
						{ value: "email", label: emails > 0 ? `Emails ${emails}` : "Emails" },
						{ value: "call", label: "Calls" },
						{ value: "meeting", label: "Meetings" },
						{ value: "note", label: "Notes" },
					],
					onChange: (value) => HistoryMessage.PickedFilter({ filter: value }),
				}),
				h.span.attrs(sx(styles.total)).children(formatCount(matching.length, "entry", "entries")),
			),
			Activity(h, {
				key: `history:${filter}`,
				props: { label, entries: matching.map((touch) => entry(touch, names, deals)), now, order: "newest-first", shown: 25, locale: localeOf(h, undefined) ?? "en-US" },
			}),
		)
	},
})

// ---------------------------------------------------------------------------------------------------

const LogKind = Schema.Literals(["note", "call", "email", "meeting"])

const LogTouchMessage = UiSchema.TaggedEnum({
	PickedKind: { kind: Schema.String },
	UpdatedSubject: { subject: Schema.String },
	UpdatedBody: { body: Schema.String },
	UpdatedMinutes: { minutes: Schema.String },
	SubmittedLog: {},
})

export const LogTouchEvents = UiSchema.TaggedEnum({
	/** log this; re-key the composer once it's logged to start the next one empty */
	RequestedSubmit: { touch: NewTouch },
})

const placeholders = {
	note: ["Title (optional)", "What did you learn?"],
	call: ["Who you spoke with (optional)", "What was said, and what happens next?"],
	email: ["Subject", "Paste the email, or sum it up"],
	meeting: ["Meeting title (optional)", "Who came, what was decided, what's next?"],
} as const

/** The form above a timeline that logs a note, a call, an email or a meeting. */
export const LogTouch = Html.component({
	name: "LogTouch",
	props: Schema.Struct({
		deal: Schema.NullOr(Schema.String),
		company: Schema.NullOr(Schema.String),
		people: Schema.Array(Schema.String),
		/** the backend's answer to the last log, when it refused */
		error: Schema.optional(Schema.NullOr(Schema.String)),
		/** a log is on its way */
		busy: Schema.optional(Schema.Boolean),
	}),
	model: Schema.Struct({ kind: LogKind, subject: Schema.String, body: Schema.String, minutes: Schema.String, problem: Schema.NullOr(Schema.String) }),
	message: LogTouchMessage,
	events: LogTouchEvents,
	reads: { locale: localeSource },
}).make({
	init: () => ({ kind: "note", subject: "", body: "", minutes: "", problem: null }),
	update: {
		PickedKind: ($, { kind }) => $.evolve({ kind: Schema.is(LogKind)(kind) ? kind : "note", problem: null }),
		UpdatedSubject: ($, { subject }) => $.evolve({ subject, problem: null }),
		UpdatedBody: ($, { body }) => $.evolve({ body, problem: null }),
		UpdatedMinutes: ($, { minutes }) => $.evolve({ minutes }),
		SubmittedLog: ($) => {
			const { kind, subject, body, minutes } = $.model
			if ($.props.busy === true) return $.model
			if (subject.trim() === "" && body.trim() === "") return $.evolve({ problem: "Write what happened first." })
			const length = Number.parseInt(minutes, 10)
			return $.emit(LogTouchEvents.RequestedSubmit({ touch: {
				kind, deal: $.props.deal, company: $.props.company, people: $.props.people, subject, body,
				...(Number.isFinite(length) && length > 0 && (kind === "call" || kind === "meeting") ? { minutes: length } : {}),
			} }))
		},
	},
	view: (h, model) => {
		const [subjectHint, bodyHint] = placeholders[model.kind]
		const timed = model.kind === "call" || model.kind === "meeting"
		const problem = model.problem ?? h.props.error ?? null
		return h.form.attrs({ novalidate: "", "aria-label": "Log activity", ...sx(styles.composer) })
			.on("submit", LogTouchMessage.SubmittedLog(), { preventDefault: true })
			.on("keydown", HtmlKeyboard.shortcuts([{ key: "Enter", mod: true, whileTyping: true, message: LogTouchMessage.SubmittedLog() }]), { preventDefault: true })
			.children(
				SegmentedControl(h, {
					label: "Kind", size: "sm", value: model.kind,
					options: [{ value: "note", label: "Note" }, { value: "call", label: "Call" }, { value: "email", label: "Email" }, { value: "meeting", label: "Meeting" }],
					onChange: (kind) => LogTouchMessage.PickedKind({ kind }),
				}),
				h.div.attrs(sx(styles.composerRow)).children(
					h.div.attrs(sx(styles.grow)).children(Input(h).attrs({ "aria-label": "Subject", placeholder: subjectHint, autocomplete: "off" })
						.value(model.subject).on("input", ({ value }) => LogTouchMessage.UpdatedSubject({ subject: value }))),
					timed && h.div.attrs(sx(styles.minutes)).children(Input(h).attrs({ "aria-label": "Minutes", type: "number", min: "0", inputmode: "numeric", placeholder: "Minutes" })
						.value(model.minutes).on("input", ({ value }) => LogTouchMessage.UpdatedMinutes({ minutes: value }))),
				),
				Textarea(h, { style: styles.body2 }).attrs({ "aria-label": "Details", rows: "3", placeholder: bodyHint,
					"aria-invalid": problem === null ? undefined : "true", "aria-describedby": problem === null ? undefined : "log-problem" })
					.value(model.body).on("input", ({ value }) => LogTouchMessage.UpdatedBody({ body: value })),
				problem !== null && h.p.attrs({ id: "log-problem", role: "alert", ...sx(styles.error) }).children(problem),
				h.div.attrs(sx(styles.composerActions)).children(
					h.span.attrs(sx(styles.hint)).children(Kbd(h, "mod+enter", { size: "sm" }), "to log"),
					Button(h, { tone: "primary", size: "sm", type: "submit" }).attrs({ "aria-busy": h.props.busy === true ? "true" : undefined })
						.children(h.props.busy === true ? "Logging…" : `Log ${model.kind}`),
				),
			)
	},
})
