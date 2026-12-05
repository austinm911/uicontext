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
import { since } from "../../shared/clock.ts"
import { TemplateIcon, type TemplateIconName } from "../../shared/Frame.ts"
import { NewTouch, stageLabel, Touch, TouchKind } from "../domain/Crm.ts"
import { dealHref, emailHref } from "../routes.ts"
import { clockTime, count, day, localDate } from "./format.ts"

// The memory of a relationship: every email, call, meeting, note and stage change, newest first,
// grouped by day, with a filter by kind. `LogTouch` sits above it and records the next one.

const narrow = "@container (max-width: 520px)"

const styles = stylex.create({
	root: { containerType: "inline-size", display: "grid", gap: space.lg, minWidth: 0 },
	filters: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
	total: { color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	group: { display: "grid", gap: space.xs },
	groupLabel: { margin: 0, paddingBlock: space.xs, color: color.faint, fontSize: font.xs, fontWeight: 500 },
	list: { listStyle: "none", margin: 0, padding: 0, display: "grid" },
	entry: { position: "relative", display: "grid", gridTemplateColumns: "28px minmax(0, 1fr)", columnGap: space.md, paddingBottom: space.lg },
	// the thread between icons: the entries read as one history
	rail: { position: "absolute", insetInlineStart: 13.5, top: 30, bottom: 2, width: 1, backgroundColor: color.line },
	icon: { display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: corner.pill, flexShrink: 0, color: color.muted, backgroundColor: color.raised,
		boxShadow: `inset 0 0 0 ${stroke.hairline} ${color.line}` },
	email: { color: "light-dark(#1d5fb4, #8ab8f5)", backgroundColor: "light-dark(#eaf2fd, #16263b)" },
	call: { color: "light-dark(#18794e, #6fd3a2)", backgroundColor: "light-dark(#e8f6ef, #13281f)" },
	meeting: { color: "light-dark(#6d3fc8, #b9a0f4)", backgroundColor: "light-dark(#f1ebfc, #241a38)" },
	stage: { color: "light-dark(#a3530b, #f0b46b)", backgroundColor: "light-dark(#fdf1e4, #2d2013)" },
	body: { display: "grid", gap: space.xxs, minWidth: 0, paddingTop: 4 },
	line: { display: "flex", alignItems: "baseline", gap: space.sm, minWidth: 0, fontSize: font.sm },
	what: { flexGrow: 1, minWidth: 0, color: color.muted, overflowWrap: "anywhere" },
	who: { color: color.fg, fontWeight: 500 },
	when: { flexShrink: 0, color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
	subject: { margin: 0, fontSize: font.sm, fontWeight: 500, color: color.fg, overflowWrap: "anywhere" },
	subjectLink: { color: { default: color.fg, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.accent } }, textDecoration: "none", borderRadius: `calc(${corner.control} - 2px)`,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	text: { margin: 0, fontSize: font.sm, color: color.muted, lineHeight: 1.5, whiteSpace: "pre-line", overflowWrap: "anywhere", maxWidth: "65ch",
		display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden" },
	deal: { fontSize: font.xs, color: { default: color.faint, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } }, textDecoration: "none", overflowWrap: "anywhere" },
	empty: { margin: 0, paddingBlock: space.xl, color: color.muted, fontSize: font.sm, textAlign: "center" },
	more: { justifySelf: "start" },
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

const kindIcon: Record<TouchKind, TemplateIconName> = { email: "mail", call: "phone", meeting: "people", note: "note", stage: "stage" }
const kindTint = { email: styles.email, call: styles.call, meeting: styles.meeting, note: null, stage: styles.stage } as const

const Filter = Schema.Literals(["all", "email", "call", "meeting", "note"])
type Filter = typeof Filter.Type

const TimelineMessage = UiSchema.TaggedEnum({ PickedFilter: { filter: Schema.String }, ClickedMore: {} })

const PAGE = 25

/** What one entry says before its subject: "Jordan Ellis logged a call · 25 min". */
const headline = (touch: Touch, names: Readonly<Record<string, string>>) => {
	const actor = names[touch.actor] ?? "Someone"
	const contact = touch.people.map((id) => names[id]).find((n) => n !== undefined)
	switch (touch.kind) {
		case "email": return touch.direction === "in"
			? { who: contact ?? "A contact", what: "emailed" }
			: { who: actor, what: contact === undefined ? "sent an email" : `emailed ${contact}` }
		case "call": return { who: actor, what: `logged a call${touch.minutes === undefined ? "" : ` · ${touch.minutes} min`}` }
		case "meeting": return { who: actor, what: `logged a meeting${touch.minutes === undefined ? "" : ` · ${touch.minutes} min`}` }
		case "note": return { who: actor, what: "added a note" }
		case "stage": return { who: actor, what: `moved it from ${stageLabel(touch.from ?? "")} to ${stageLabel(touch.to ?? "")}` }
	}
}

const dayLabel = (date: string, today: string) => {
	const diff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000)
	return diff === 0 ? "Today" : diff === 1 ? "Yesterday" : day(date, today)
}

export const Timeline = Html.component({
	name: "Timeline",
	props: Schema.Struct({
		label: Schema.String,
		/** newest first */
		touches: Schema.Array(Touch),
		now: Schema.String,
		/** names of teammates and contacts, by id */
		names: Schema.Record(Schema.String, Schema.String),
		/** the deal each entry belongs to, by id, when the timeline spans several deals */
		deals: Schema.optional(Schema.Record(Schema.String, Schema.String)),
	}),
	model: Schema.Struct({ filter: Filter, shown: Schema.Number }),
	message: TimelineMessage,
}).make({
	init: () => ({ filter: "all", shown: PAGE }),
	update: {
		PickedFilter: ($, { filter }) => $.evolve({ filter: Schema.is(Filter)(filter) ? filter : "all", shown: PAGE }),
		ClickedMore: ($) => $.evolve({ shown: (n) => n + PAGE }),
	},
	view: (h, { filter, shown }) => {
		const { touches, now, names, deals, label } = h.props
		const today = localDate(now)
		const matching = filter === "all" ? touches : touches.filter((t) => t.kind === filter)
		const visible = matching.slice(0, shown)
		const groups: Array<{ readonly date: string; readonly items: Array<Touch> }> = []
		for (const touch of visible) {
			const date = localDate(touch.at)
			const last = groups.at(-1)
			if (last?.date === date) last.items.push(touch)
			else groups.push({ date, items: [touch] })
		}
		const counts = (kind: TouchKind) => touches.filter((t) => t.kind === kind).length
		return h.section.attrs({ "aria-label": label, ...sx(styles.root) }).children(
			h.div.attrs(sx(styles.filters)).children(
				SegmentedControl(h, {
					label: "Show", size: "sm", value: filter,
					options: [
						{ value: "all", label: "All" },
						{ value: "email", label: counts("email") > 0 ? `Emails ${counts("email")}` : "Emails" },
						{ value: "call", label: "Calls" },
						{ value: "meeting", label: "Meetings" },
						{ value: "note", label: "Notes" },
					],
					onChange: (value) => TimelineMessage.PickedFilter({ filter: value }),
				}),
				h.span.attrs(sx(styles.total)).children(count(matching.length, "entry", "entries")),
			),
			matching.length === 0
				? h.p.attrs(sx(styles.empty)).children(filter === "all" ? "Nothing logged yet. Log a call, a meeting or a note above." : "Nothing of this kind yet.")
				: groups.map((group) => h.div.key(group.date).attrs(sx(styles.group)).children(
					h.h3.attrs(sx(styles.groupLabel)).children(dayLabel(group.date, today)),
					h.ol.attrs(sx(styles.list)).children(group.items.map((touch, index) => {
						const { who, what } = headline(touch, names)
						const dealName = deals !== undefined && touch.deal !== null ? deals[touch.deal] : undefined
						return h.li.key(touch.id).attrs(sx(styles.entry)).children(
							index < group.items.length - 1 && h.span.attrs({ "aria-hidden": "true", ...sx(styles.rail) }),
							h.span.attrs({ "aria-hidden": "true", ...sx(styles.icon, kindTint[touch.kind]) }).children(TemplateIcon(h, kindIcon[touch.kind], 14)),
							h.div.attrs(sx(styles.body)).children(
								h.div.attrs(sx(styles.line)).children(
									h.span.attrs(sx(styles.what)).children(h.span.attrs(sx(styles.who)).children(who), ` ${what}`),
									h.time.attrs({ datetime: touch.at, title: `${day(localDate(touch.at), today)}, ${clockTime(touch.at)}`, ...sx(styles.when) })
										.children(Date.parse(now) - Date.parse(touch.at) < 86_400_000 ? since(touch.at, now) : clockTime(touch.at)),
								),
								touch.kind !== "stage" && touch.subject !== "" && (touch.kind === "email"
									? h.a.attrs({ href: emailHref(touch.id), ...sx(styles.subject, styles.subjectLink) }).children(touch.subject)
									: h.p.attrs(sx(styles.subject)).children(touch.subject)),
								touch.body !== "" && h.p.attrs(sx(styles.text)).children(touch.body),
								dealName !== undefined && touch.deal !== null && h.a.attrs({ href: dealHref(touch.deal), ...sx(styles.deal) }).children(dealName),
							),
						)
					})),
				)),
			matching.length > visible.length && Button(h, { size: "sm", emphasis: "ghost", style: styles.more }).on("click", TimelineMessage.ClickedMore())
				.children(`Show ${Math.min(PAGE, matching.length - visible.length)} more`),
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
