import { Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Item, Property, RecordViewEvents, ViewInput, viewOf, visibleFields } from "../domain/Record.ts"
import { sx } from "../Sx.ts"
import { color, font, radius, space } from "../tokens.stylex.ts"
import { filterItems } from "./Filter.ts"
import { formatValue, isEmpty, sortItems, ValueView } from "./Property.ts"
import { titleOf } from "./Gallery.ts"
import { Empty } from "./States.ts"

// K-CALENDAR: records on a month of days, by a date field (`view.start`, a database's calendar
// view). The month is the app's (usually in the URL): Previous, Today and Next ask for another month
// with `RequestedMonth`, and so do PageUp and PageDown (Shift for a year) anywhere in the calendar.
// When the app prints `links`, the three are real links instead. Each record is a link to its page
// (a button that asks to open it when it has no href). A native table: a caption-like heading, weekday column headers (Intl, in the locale's
// words), one row per week. `view.filter` and `view.sort` choose and order a day's records; each
// chip shows the title and a few fields as their glyphs, and every visible field in its tooltip.
// Agents see the month's records and can open one or ask for another month.

export const CalendarProps = Schema.Struct({
	/** what these records are: "Tasks" */
	label: Schema.String,
	/** the records to show, in the order the app gives them */
	records: Schema.Array(Item),
	/** the fields the records share: their kinds, choices and formats */
	fields: Schema.Array(Property),
	/** how records show: `start` is the date field they sit on (the first date field by default), with `filter`, `sort` and `hidden` */
	view: Schema.optional(ViewInput),
	/** the fields a chip shows after its title, compactly; the first visible select field by default */
	chip: Schema.optional(Schema.Array(Schema.String)),
	/** the month shown, "2026-12" (see `monthOf`) */
	month: Schema.String,
	/** the links to the months around this one, printed by the app (see `shiftMonth`); without them the buttons ask with `RequestedMonth` */
	links: Schema.optional(Schema.Struct({ previous: Schema.String, next: Schema.String, today: Schema.String })),
	/** draw Previous, Today and Next above the month; true by default. Off when the app draws its own */
	controls: Schema.optional(Schema.Boolean),
	/** today, "2026-12-03"; the device's date by default, read once the calendar is in the page */
	today: Schema.optional(Schema.String),
	/** the first day of the week, 0 (Sunday) to 6; Sunday by default */
	weekStart: Schema.optional(Schema.Number),
	/** the locale numbers and dates are formatted in; the browser's by default */
	locale: Schema.optional(Schema.String),
	/** the id agents know this view by; the label by default */
	agentId: Schema.optional(Schema.String),
})
export type CalendarProps = typeof CalendarProps.Type

// The month and its records come from props. `today` is the device's date when the app doesn't pass one.
// The view never reads the clock: a server or build-time render would bake in its own date and the client
// could disagree on hydration. So `init` leaves it null and the `ReadToday` mount, which runs only in the
// browser after hydration, fills it in. Until then no day is marked as today.
const CalendarModel = Schema.Struct({ today: Schema.NullOr(Schema.String) })
type CalendarModel = typeof CalendarModel.Type

export const CalendarMessage =UiSchema.TaggedEnum({
	ActivatedRecord: { item: Schema.String },
	ChoseMonth: { month: Schema.String },
	PressedPageKey: { key: Schema.String, shift: Schema.Boolean },
	CompletedReadToday: { today: Schema.String },
})

/** The record-view events (a calendar only asks to open), and `RequestedMonth`. */
export const CalendarEvents = UiSchema.TaggedEnum({
	...RecordViewEvents,
	/** asks for another month ("2027-01"): from Previous, Today or Next, PageUp or PageDown, or an agent */
	RequestedMonth: { month: Schema.String },
})

const pad = (n: number) => String(n).padStart(2, "0")
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/u

/** "2026-12" for a month; the current month when the text isn't one. */
export const monthOf = (text: string | undefined | null, now = new Date()): string =>
	text !== undefined && text !== null && MONTH.test(text) ? text : `${now.getFullYear()}-${pad(now.getMonth() + 1)}`

/** The month `by` months after `month` ("2026-12", 1 → "2027-01"). */
export const shiftMonth = (month: string, by: number): string => {
	const [y = 1970, m = 1] = month.split("-").map(Number)
	const d = new Date(Date.UTC(y, m - 1 + by, 1))
	return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}

const localToday = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

/** Reads the device's date. A mount, so it never runs on the server and the first client render matches it. */
const ReadToday = Mount.make("Calendar.ReadToday", {}, (_node: HTMLElement) => Effect.sync(() => localToday()))

/** The weeks shown for a month: whole weeks from `weekStart`, each seven "YYYY-MM-DD" days. */
export const weeksOf = (month: string, weekStart = 0): ReadonlyArray<ReadonlyArray<string>> => {
	const [y = 1970, m = 1] = month.split("-").map(Number)
	const first = new Date(Date.UTC(y, m - 1, 1))
	const lead = (first.getUTCDay() - weekStart + 7) % 7
	const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
	const count = Math.ceil((lead + days) / 7) * 7
	const start = Date.UTC(y, m - 1, 1 - lead)
	const all = Array.from({ length: count }, (_, i) => new Date(start + i * 86_400_000).toISOString().slice(0, 10))
	return Array.from({ length: count / 7 }, (_, w) => all.slice(w * 7, w * 7 + 7))
}

const dateProperty = (props: CalendarProps) => {
	const start = props.view?.start
	return props.fields.find((p) => (start === undefined ? p.kind === "date" : p.key === start))
}

/** The records the view's filter lets through, in its order. */
const shownRecords = (props: CalendarProps) => {
	const view = viewOf(props.view, "calendar")
	return sortItems(filterItems(props.records, view.filter, props.fields), props.fields, view.sort, props.locale)
}

/** The fields a chip shows after its title. */
const chipFields = (props: CalendarProps, date: Property) => {
	const visible = visibleFields(props.fields, viewOf(props.view, "calendar")).filter((f) => f.key !== date.key)
	if (props.chip === undefined) return visible.filter((f) => f.kind === "select").slice(0, 1)
	return props.chip.flatMap((key) => visible.filter((f) => f.key === key))
}

/** Each record's day ("YYYY-MM-DD") on the date field; records without one are left out. */
const byDay = (props: CalendarProps, key: string) => {
	const days = new Map<string, Array<Item>>()
	for (const item of shownRecords(props)) {
		const v = item.values[key]
		if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}/u.test(v)) continue
		const day = v.slice(0, 10)
		days.set(day, [...(days.get(day) ?? []), item])
	}
	return days
}

const SNAPSHOT_RECORDS = 20

const CalendarAgent = Agent.contract({
	component: "Calendar",
	message: CalendarMessage,
	id: (props: CalendarProps) => props.agentId ?? `calendar:${props.label}`,
	label: (_model: CalendarModel, props) => props.label,
	snapshot: {
		schema: Schema.Struct({
			/** the records the view's filter lets through, dated or not */
			records: Schema.Number,
			month: Schema.String,
			dateField: Schema.NullOr(Schema.String),
			shown: Schema.Array(Schema.Struct({ id: Schema.String, title: Schema.String, date: Schema.String })),
			more: Schema.Number,
			undated: Schema.Number,
		}),
		from: (_model, props) => {
			const date = dateProperty(props)
			const records = shownRecords(props).length
			if (date === undefined) return { records, month: props.month, dateField: null, shown: [], more: 0, undated: records }
			const days = byDay(props, date.key)
			const inMonth = [...days.entries()]
				.filter(([day]) => day.startsWith(props.month))
				.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
				.flatMap(([day, items]) => items.map((i) => ({ id: i.id, title: titleOf(i), date: day })))
			const dated = [...days.values()].reduce((n, items) => n + items.length, 0)
			return {
				records,
				month: props.month,
				dateField: date.label,
				shown: inMonth.slice(0, SNAPSHOT_RECORDS),
				more: Math.max(0, inMonth.length - SNAPSHOT_RECORDS),
				undated: records - dated,
			}
		},
	},
	choices: (_model, props) => props.records.map((i) => ({ value: i.id, label: titleOf(i) })),
	actions: {
		ActivatedRecord: {
			description: "Open a record by id",
			check: (_model, props, m: { readonly item: string }) =>
				props.records.some((i) => i.id === m.item) ? undefined : `There's no record ${m.item}.`,
		},
		ChoseMonth: {
			description: 'Show another month, "YYYY-MM"',
			check: (_model, _props, m: { readonly month: string }) =>
				MONTH.test(m.month) ? undefined : `${m.month} isn't a month like 2026-12.`,
			settled: (_model, props, m: { readonly month: string }) => props.month === m.month,
		},
	},
})

const line = { borderWidth: 1, borderStyle: "solid", borderColor: color.line } as const

// A calendar narrower than this shows dots on its days and lists the month's records under the grid,
// since a day is too narrow for a title.
const NARROW = "@container calendar (max-width: 520px)"

const styles = stylex.create({
	root: {
		display: "flex",
		flexDirection: "column",
		flexGrow: 1,
		minHeight: 0,
		padding: space.lg,
		gap: space.md,
		containerType: "inline-size",
		containerName: "calendar",
	},
	head: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.md },
	title: { margin: 0, marginInlineEnd: "auto", fontSize: font.lg, fontWeight: 600, letterSpacing: "-0.01em", color: color.fg },
	navGroup: { display: "inline-flex", alignItems: "center", gap: space.xxs },
	nav: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		boxSizing: "border-box",
		height: 28,
		minWidth: 28,
		margin: 0,
		paddingInline: space.sm,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: "transparent",
		borderRadius: radius.md,
		color: { default: color.muted, ":hover": color.fg, ":disabled": color.faint },
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: 500,
		lineHeight: 1,
		textDecoration: "none",
		cursor: { default: "pointer", ":disabled": "default" },
		backgroundColor: { default: "transparent", ":hover:not(:disabled)": color.hover },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 1,
	},
	navToday: { borderColor: color.line, color: color.fg, paddingInline: space.md },
	arrow: { fontSize: font.lg, lineHeight: 1, marginTop: -2 },
	table: {
		width: "100%",
		flexGrow: 1,
		tableLayout: "fixed",
		borderCollapse: "collapse",
	},
	weekday: {
		paddingBlock: space.sm,
		fontSize: font.xs,
		fontWeight: 500,
		color: color.muted,
		textAlign: "start",
		paddingInline: space.sm,
	},
	day: {
		...line,
		height: { default: 96, [NARROW]: 52 },
		padding: space.xs,
		verticalAlign: "top",
		backgroundColor: color.panel,
		overflow: "hidden",
	},
	outside: { backgroundColor: color.raised },
	outsideNumber: { color: color.faint },
	number: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		minWidth: 20,
		height: 20,
		boxSizing: "border-box",
		paddingInline: space.xs,
		marginBottom: space.xxs,
		borderRadius: radius.full,
		fontSize: font.xs,
		fontWeight: 500,
		fontVariantNumeric: "tabular-nums",
		color: color.muted,
	},
	today: { backgroundColor: color.fg, color: color.accentFg, fontWeight: 600 },
	chips: { display: { default: "flex", [NARROW]: "none" }, flexDirection: "column", gap: space.xxs, margin: 0, padding: 0, listStyle: "none" },
	// on a narrow calendar a day shows a dot per record (up to three); the agenda below names them
	dots: { display: { default: "none", [NARROW]: "flex" }, flexWrap: "wrap", gap: 3, paddingInline: space.xxs },
	dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: color.accent },
	agenda: { display: { default: "none", [NARROW]: "grid" }, gap: space.md, margin: 0, padding: 0, listStyle: "none" },
	agendaDay: { display: "grid", gap: space.xs },
	agendaDate: { margin: 0, fontSize: font.xs, fontWeight: 600, color: color.muted },
	agendaToday: { color: color.fg },
	agendaList: { display: "flex" },
	agendaChip: { height: 32, lineHeight: "32px", paddingInline: space.md, fontSize: font.sm },
	chip: {
		display: "flex",
		alignItems: "center",
		gap: space.xs,
		width: "100%",
		boxSizing: "border-box",
		height: 20,
		lineHeight: "20px",
		paddingInline: { default: space.sm, "@media (max-width: 560px)": space.xs },
		paddingBlock: 0,
		borderWidth: 0,
		borderRadius: radius.sm,
		fontFamily: "inherit",
		fontSize: font.xs,
		textAlign: "start",
		color: color.fg,
		textDecoration: "none",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
		cursor: "pointer",
		transitionProperty: "background-color",
		transitionDuration: { default: "120ms", "@media (prefers-reduced-motion: reduce)": "0s" },
		backgroundColor: { default: color.raised, ":hover": color.selected },
		boxShadow: `inset 0 0 0 1px ${color.line}`,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	chipTitle: { flexGrow: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	// on a phone a day is too narrow for glyphs: the title alone
	chipMark: { display: { default: "inline-flex", "@media (max-width: 560px)": "none" }, flexShrink: 0, alignItems: "center" },
	agendaMark: { display: "inline-flex", flexShrink: 0, alignItems: "center" },
})

/** A month of days with each record on its date, and links to the months around it. */
export const Calendar = Html.component({
	name: "Calendar",
	props: CalendarProps,
	model: CalendarModel,
	message: CalendarMessage,
	events: CalendarEvents,
}).make({
	init: () => ({ today: null }),
	subscriptions: ($) => [CalendarAgent($)],
	update: {
		ActivatedRecord: ($, { item }) =>
			$.props.records.some((i) => i.id === item) ? $.emit(CalendarEvents.RequestedOpen({ item })) : $.model,
		ChoseMonth: ($, { month }) =>
			MONTH.test(month) && month !== $.props.month ? $.emit(CalendarEvents.RequestedMonth({ month })) : $.model,
		PressedPageKey: ($, { key, shift }) => {
			const today = $.props.today ?? $.model.today
			const from = MONTH.test($.props.month) ? $.props.month : today?.slice(0, 7)
			if (from === undefined) return $.model
			const by = (key === "PageUp" ? -1 : 1) * (shift ? 12 : 1)
			return $.emit(CalendarEvents.RequestedMonth({ month: shiftMonth(from, by) }))
		},
		CompletedReadToday: ($, { today }) => $.evolve({ today }),
	},
	view: (h, model) => {
		const props = h.props
		const date = dateProperty(props)
		if (date === undefined) {
			return Empty(h, {
				title: "No date field",
				hint: "A calendar places records on a date field. Add one to see these records by date.",
			})
		}
		const today = props.today ?? model.today
		// a month that isn't one falls back to today's; before the date is known, to January 1970
		const month = MONTH.test(props.month) ? props.month : (today?.slice(0, 7) ?? "1970-01")
		const weekStart = Math.min(6, Math.max(0, Math.trunc(props.weekStart ?? 0)))
		const weeks = weeksOf(month, weekStart)
		const days = byDay(props, date.key)
		const marks = chipFields(props, date)
		const tipFields = visibleFields(props.fields, viewOf(props.view, "calendar")).filter((f) => f.key !== date.key)
		// the fields' glyphs lead and the title takes the rest, so a narrow day still reads the title
		const chipBody = (item: Item, mark: typeof styles.chipMark = styles.chipMark) => [
			...marks
				.filter((f) => !isEmpty(item.values[f.key]) || f.error !== undefined)
				.map((f) =>
					h.span
						.key(f.key)
						.attrs({ "aria-hidden": "true", ...sx(mark) })
						.children(ValueView(h, { property: f, value: item.values[f.key], compact: true, locale: props.locale })),
				),
			h.span.attrs(sx(styles.chipTitle)).children(item.title === "" ? "Unnamed record" : item.title),
		]
		const tip = (item: Item) =>
			[
				titleOf(item),
				...tipFields.flatMap((f) => {
					const text = formatValue(f, item.values[f.key], props.locale)
					return text === "" ? [] : [`${f.label}: ${text}`]
				}),
			].join("\n")
		const [y = 1970, m = 1] = month.split("-").map(Number)
		const title = new Intl.DateTimeFormat(props.locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
			new Date(Date.UTC(y, m - 1, 1)),
		)
		const weekday = (style: "short" | "long") => new Intl.DateTimeFormat(props.locale, { weekday: style, timeZone: "UTC" })
		const dayLabel = new Intl.DateTimeFormat(props.locale, { dateStyle: "full", timeZone: "UTC" })
		const chip = (item: Item, agenda: boolean) =>
			item.href === undefined
				? h.button
						.attrs({ type: "button", title: tip(item), "aria-label": titleOf(item), ...sx(styles.chip, agenda && styles.agendaChip) })
						.on("click", CalendarMessage.ActivatedRecord({ item: item.id }))
						.children(...chipBody(item, agenda ? styles.agendaMark : styles.chipMark))
				: h.a
						.attrs({ href: item.href, title: tip(item), "aria-label": titleOf(item), ...sx(styles.chip, agenda && styles.agendaChip) })
						.children(...chipBody(item, agenda ? styles.agendaMark : styles.chipMark))
		const agendaDays = weeks.flat().filter((day) => day.startsWith(month) && (days.get(day)?.length ?? 0) > 0)
		const agendaLabel = new Intl.DateTimeFormat(props.locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
		const titleId = h.id("calendar-title")
		const arrow = (glyph: string) => h.span.attrs({ "aria-hidden": "true", ...sx(styles.arrow) }).children(glyph)
		const nav =
			props.links !== undefined
				? h.div.attrs({ role: "group", "aria-label": "Month", ...sx(styles.navGroup) }).children(
						h.a
							.attrs({ href: props.links.previous, "aria-label": "Previous month", "aria-keyshortcuts": "PageUp", ...sx(styles.nav) })
							.children(arrow("‹")),
						h.a.attrs({ href: props.links.today, ...sx(styles.nav, styles.navToday) }).children("Today"),
						h.a
							.attrs({ href: props.links.next, "aria-label": "Next month", "aria-keyshortcuts": "PageDown", ...sx(styles.nav) })
							.children(arrow("›")),
					)
				: props.controls !== false &&
					h.div.attrs({ role: "group", "aria-label": "Month", ...sx(styles.navGroup) }).children(
						h.button
							.attrs({ type: "button", "aria-label": "Previous month", "aria-keyshortcuts": "PageUp", ...sx(styles.nav) })
							.on("click", CalendarMessage.ChoseMonth({ month: shiftMonth(month, -1) }))
							.children(arrow("‹")),
						h.button
							.attrs({
								type: "button",
								// the device's date is read once the calendar is in the page
								disabled: today === null ? "" : undefined,
								...sx(styles.nav, styles.navToday),
							})
							.on("click", CalendarMessage.ChoseMonth({ month: today?.slice(0, 7) ?? month }))
							.children("Today"),
						h.button
							.attrs({ type: "button", "aria-label": "Next month", "aria-keyshortcuts": "PageDown", ...sx(styles.nav) })
							.on("click", CalendarMessage.ChoseMonth({ month: shiftMonth(month, 1) }))
							.children(arrow("›")),
					)
		return h.section
			.attrs({ "aria-label": `${props.label} by ${date.label}`, ...sx(styles.root) })
			.on(
				"keydown",
				({ key, shift, alt, ctrl, meta, editable }) =>
					(key === "PageUp" || key === "PageDown") && !alt && !ctrl && !meta && !editable
						? CalendarMessage.PressedPageKey({ key, shift })
						: undefined,
				{ preventDefault: true },
			)
			.children(
			h.div.attrs(sx(styles.head)).children(h.h2.attrs({ id: titleId, ...sx(styles.title) }).children(title), nav),
			h.table
				.attrs({ "aria-labelledby": titleId, ...sx(styles.table) })
				.onMount(ReadToday({}).pipe(Mount.map((today) => CalendarMessage.CompletedReadToday({ today }))))
				.children(
				h.thead.children(
					h.tr.children(
						...weeks[0]!.map((day) => {
							const d = new Date(`${day}T00:00:00Z`)
							return h.th
								.key(`h-${d.getUTCDay()}`)
								.attrs({ scope: "col", abbr: weekday("long").format(d), ...sx(styles.weekday) })
								.children(weekday("short").format(d))
						}),
					),
				),
				h.tbody.children(
					...weeks.map((week) =>
						h.tr.key(week[0]!).children(
							...week.map((day) => {
								const records = days.get(day) ?? []
								const d = new Date(`${day}T00:00:00Z`)
								return h.td
									.key(day)
									.attrs(sx(styles.day, !day.startsWith(month) && styles.outside))
									.children(
										h.time
											.attrs({
												datetime: day,
												"aria-label": dayLabel.format(d),
												"aria-current": day === today ? "date" : undefined,
												...sx(styles.number, !day.startsWith(month) && styles.outsideNumber, day === today && styles.today),
											})
											.children(String(d.getUTCDate())),
										records.length > 0 &&
											h.ul.attrs(sx(styles.chips)).children(...records.map((item) => h.li.key(item.id).children(chip(item, false)))),
										records.length > 0 &&
											h.span
												.attrs({ "aria-hidden": "true", ...sx(styles.dots) })
												.children(...records.slice(0, 3).map((item) => h.span.key(item.id).attrs(sx(styles.dot)))),
									)
							}),
						),
					),
				),
			),
			agendaDays.length > 0 &&
				h.ol.attrs({ "aria-label": `${title} agenda`, ...sx(styles.agenda) }).children(
					...agendaDays.map((day) =>
						h.li.key(day).attrs(sx(styles.agendaDay)).children(
							h.h3
								.attrs(sx(styles.agendaDate, day === today && styles.agendaToday))
								.children(h.time.attrs({ datetime: day }).children(agendaLabel.format(new Date(`${day}T00:00:00Z`)))),
							h.ul
								.attrs(sx(styles.chips, styles.agendaList))
								.children(...(days.get(day) ?? []).map((item) => h.li.key(item.id).children(chip(item, true)))),
						),
					),
				),
		)
	},
})
