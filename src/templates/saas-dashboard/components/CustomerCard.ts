import { Command, Component, UiSchema } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../agent/Agent.ts"
import { Avatar } from "../../../Avatar.ts"
import { Badge } from "../../../Badge.ts"
import { Button } from "../../../Button.ts"
import { Textarea } from "../../../FormControls.ts"
import { QueryView } from "../../../QueryView.ts"
import { EmptyState } from "../../../States.ts"
import { SkeletonList } from "../../../Skeleton.ts"
import { sx } from "../../../Sx.ts"
import { color, corner, font, space } from "../../../tokens.stylex.ts"
import { since } from "../../shared/clock.ts"
import { FrameIcon } from "../../../AppFrame.ts"
import { type Activity, CustomersTag, statusLabel } from "../domain/Dashboard.ts"
import { GetCustomer } from "../queries/GetCustomer.ts"
import { ReloadDashboard } from "../queries/ReloadDashboard.ts"
import { customerHref } from "../routes.ts"
import { Dashboard, DashboardLive } from "../services/Dashboard.ts"
import { count, dateOf, perMonth, signedMoney } from "./format.ts"
import { formatNumber } from "../../../domain/Format.ts"
import { localeSource } from "../../../Locale.ts"

// One account: who they are, what they pay and how healthy they are, what happened to them, and
// the team's notes. The side panel shows it narrow, for the account picked anywhere; the account's
// own tab shows it wide. Adding a note goes through the service and shows at once on success.

const CustomerCardMessage = UiSchema.TaggedEnum({
	UpdatedNote: { body: Schema.String },
	/** the form's button, or ⌘Enter in the field */
	RequestedSaveNote: {},
	SucceededAddNote: {},
	FailedAddNote: { reason: Schema.String },
	ClickedRetry: {},
})

const NoteField = Html.ref("CustomerCard.note", "textarea")

/** Saves a note on an account; the card's query refetches with it. */
export class AddNote extends Command.Service<AddNote>()("dashboard/AddNote", {
	args: { customer: Schema.String, body: Schema.String },
	success: CustomerCardMessage,
	mode: "queue",
	invalidates: () => [CustomersTag],
}) {
	static readonly layer = this.toLayer(Dashboard.useSync((dashboard) => ({ customer, body }) =>
		dashboard.addNote(customer, body).pipe(Effect.match({
			onSuccess: () => CustomerCardMessage.SucceededAddNote(),
			onFailure: (error) => CustomerCardMessage.FailedAddNote({ reason: error.reason }),
		}))))
}

const CustomerCardAgent = Agent.contract({
	component: "CustomerCard",
	message: CustomerCardMessage,
	id: (props: { readonly id: string; readonly wide: boolean }) => `dashboard-customer-${props.wide ? "page" : "panel"}`,
	label: () => "Customer",
	snapshot: { schema: Schema.Struct({ draft: Schema.String }), from: (model: { readonly draft: string }) => ({ draft: model.draft }) },
	actions: {
		UpdatedNote: { description: "Write a note about this account" },
		RequestedSaveNote: { description: "Save the note written so far" },
	},
})

const kindIcon: Record<Activity["kind"], "plus" | "chart" | "download" | "check" | "close" | "chat" | "person" | "people"> = {
	signup: "plus", upgrade: "chart", downgrade: "download", payment: "check", failed: "close", ticket: "chat", login: "person", invite: "people",
}

const styles = stylex.create({
	root: { display: "grid", gap: space.xl, alignContent: "start", minWidth: 0, padding: space.xl },
	wide: { gridTemplateColumns: { default: "minmax(0, 3fr) minmax(0, 2fr)", "@container (max-width: 820px)": "minmax(0, 1fr)" }, columnGap: space.xxl, maxWidth: 1180, marginInline: "auto", width: "100%", boxSizing: "border-box" },
	column: { display: "grid", gap: space.xl, alignContent: "start", minWidth: 0 },
	head: { display: "flex", alignItems: "center", gap: space.lg, minWidth: 0 },
	who: { display: "grid", gap: 2, minWidth: 0 },
	name: { margin: 0, fontSize: font.lg, fontWeight: 600, letterSpacing: "-0.01em", overflowWrap: "anywhere" },
	domain: { margin: 0, color: color.muted, fontSize: font.sm, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	badges: { display: "flex", flexWrap: "wrap", gap: space.sm, alignItems: "center" },
	facts: { display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: space.xl, rowGap: space.md, margin: 0, fontSize: font.sm },
	term: { color: color.muted },
	value: { margin: 0, minWidth: 0, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" },
	up: { color: color.success },
	down: { color: color.danger },
	meter: { display: "flex", alignItems: "center", gap: space.sm },
	track: { flexGrow: 1, maxWidth: 120, height: 6, borderRadius: corner.pill, backgroundColor: color.selected, overflow: "hidden" },
	fill: { display: "block", height: "100%", borderRadius: corner.pill },
	good: { backgroundColor: color.success },
	fair: { backgroundColor: color.warning },
	poor: { backgroundColor: color.danger },
	width: (w: string) => ({ inlineSize: w }),
	section: { display: "grid", gap: space.md, minWidth: 0 },
	title: { margin: 0, fontSize: font.sm, fontWeight: 600 },
	list: { display: "grid", gap: 0, margin: 0, padding: 0, listStyle: "none" },
	event: { display: "grid", gridTemplateColumns: "24px minmax(0, 1fr)", gap: space.md, paddingBlock: space.sm, alignItems: "start" },
	eventIcon: { display: "grid", placeItems: "center", width: 24, height: 24, borderRadius: corner.pill, backgroundColor: color.raised, color: color.muted },
	failed: { color: color.danger },
	eventText: { margin: 0, fontSize: font.sm, lineHeight: 1.45, overflowWrap: "anywhere" },
	eventTime: { display: "block", color: color.faint, fontSize: font.xs },
	note: { display: "grid", gap: space.xs, padding: space.md, borderRadius: `calc(${corner.card} - 4px)`, backgroundColor: color.raised, fontSize: font.sm },
	noteBody: { margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.5 },
	noteMeta: { margin: 0, color: color.faint, fontSize: font.xs },
	form: { display: "grid", gap: space.sm },
	formRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md },
	hint: { margin: 0, color: color.faint, fontSize: font.xs },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
	open: { display: "inline-flex", alignItems: "center", gap: space.xs, fontSize: font.sm, color: color.accent, textDecoration: "none", borderRadius: corner.tag,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
})

const healthTone = (health: number) => (health >= 70 ? styles.good : health >= 50 ? styles.fair : styles.poor)
const statusTone = { active: "success", trial: "info", past_due: "danger", cancelling: "warning" } as const

export const CustomerCardNoDeps = Html.component({
	name: "CustomerCard",
	props: Schema.Struct({ id: Schema.String, now: Schema.String, wide: Schema.Boolean }),
	model: Schema.Struct({ draft: Schema.String, saving: Schema.Boolean, error: Schema.NullOr(Schema.String) }),
	message: CustomerCardMessage,
	reads: { locale: localeSource },
	queries: { detail: { query: GetCustomer, args: ({ props }) => ({ id: props.id }) } },
}).make({
	init: () => ({ draft: "", saving: false, error: null }),
	subscriptions: ($) => [CustomerCardAgent($)],
	update: {
		UpdatedNote: ($, { body }) => $.evolve({ draft: body, error: null }),
		RequestedSaveNote: ($) => {
			if ($.model.saving) return $.model
			if ($.model.draft.trim() === "") return $.evolve({ error: "Write something first." }).run(HtmlCommand.focus(NoteField, () => Component.noop))
			return $.evolve({ saving: true, error: null }).run(AddNote.make({ customer: $.props.id, body: $.model.draft }))
		},
		SucceededAddNote: ($) => $.evolve({ draft: "", saving: false }),
		FailedAddNote: ($, { reason }) => $.evolve({ saving: false, error: reason }),
		ClickedRetry: ($) => $.run(ReloadDashboard.make()),
	},
	view: (h, model) => {
		const result = h.queries.detail
		const { wide, now } = h.props
		// an account that isn't there is said plainly; any other failure offers Try again
		if (Option.exists(AsyncResult.error(result), (e) => e._tag === "DashboardNotFound")) {
			return h.div.attrs(sx(styles.root)).children(EmptyState(h, { heading: "h2", title: "Account not found", hint: "It may have been deleted. Pick another one from the list." }))
		}
		if (!AsyncResult.isSuccess(result)) {
			return h.div.attrs(sx(styles.root)).children(QueryView(h, result, {
				label: "Loading the account",
				loading: () => SkeletonList(h, { label: "Loading the account", shape: "rows", count: 6 }),
				copy: { Unreachable: "Couldn’t load this account." },
				retry: CustomerCardMessage.ClickedRetry(),
				ready: () => null,
			}))
		}
		const { customer: c, activity, notes } = result.value
		const change = c.mrr - c.mrrBefore
		const titleId = `customer-${wide ? "page" : "panel"}-title`
		const about = h.div.attrs(sx(styles.column)).children(
			h.div.attrs(sx(styles.head)).children(
				Avatar(h, { id: c.id, name: c.name, size: wide ? "lg" : "md", decorative: true }),
				h.div.attrs(sx(styles.who)).children(
					(wide ? h.h1 : h.h2).attrs({ id: titleId, ...sx(styles.name) }).children(c.name),
					h.p.attrs({ title: c.domain, ...sx(styles.domain) }).children(c.domain),
				),
			),
			h.div.attrs(sx(styles.badges)).children(
				Badge(h, { tone: statusTone[c.status], dot: true }).children(statusLabel[c.status]),
				Badge(h, {}).children(c.plan),
				!wide && h.a.attrs({ href: customerHref(c.id), ...sx(styles.open) }).children("Open in a tab", FrameIcon(h, "stage", 13)),
			),
			h.dl.attrs(sx(styles.facts)).children(
				h.dt.attrs(sx(styles.term)).children("Revenue"),
				h.dd.attrs(sx(styles.value)).children(
					c.status === "trial" ? `Trial, ends ${c.trialEnds === undefined ? "soon" : since(c.trialEnds, now)}` : perMonth(c.mrr),
					change !== 0 && h.span.attrs(sx(change > 0 ? styles.up : styles.down)).children(` ${signedMoney(change)} in 30 days`),
				),
				h.dt.attrs(sx(styles.term)).children("Seats"),
				h.dd.attrs(sx(styles.value)).children(`${count(c.seatsUsed, "seat")} used of ${formatNumber(c.seats, "en-US")}`),
				h.dt.attrs(sx(styles.term)).children("Health"),
				h.dd.attrs(sx(styles.value, styles.meter)).children(
					h.span.attrs({ role: "meter", "aria-valuenow": String(c.health), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": "Health", ...sx(styles.track) })
						.children(h.span.attrs(sx(styles.fill, healthTone(c.health), styles.width(`${c.health}%`)))),
					`${c.health} of 100`,
				),
				h.dt.attrs(sx(styles.term)).children("Owner"),
				h.dd.attrs(sx(styles.value)).children(c.owner),
				h.dt.attrs(sx(styles.term)).children("Contact"),
				h.dd.attrs(sx(styles.value)).children(h.a.attrs({ href: `mailto:${c.contact.email}` }).children(c.contact.name)),
				h.dt.attrs(sx(styles.term)).children("Customer since"),
				h.dd.attrs(sx(styles.value)).children(dateOf(c.signedUp)),
				h.dt.attrs(sx(styles.term)).children("Last active"),
				h.dd.attrs(sx(styles.value)).children(since(c.lastActive, now)),
			),
			ActivityList(h, activity, now),
		)
		const noteList = h.section.attrs({ "aria-labelledby": `${titleId}-notes`, ...sx(styles.section) }).children(
			h.h3.attrs({ id: `${titleId}-notes`, ...sx(styles.title) }).children(notes.length === 0 ? "Notes" : `Notes (${notes.length})`),
			h.form.attrs({ novalidate: "", ...sx(styles.form) }).on("submit", CustomerCardMessage.RequestedSaveNote(), { preventDefault: true }).children(
				Textarea(h, {}).ref(NoteField).attrs({ "aria-label": `Note about ${c.name}`, placeholder: "Add a note for the team…", rows: "3", "aria-invalid": model.error === null ? undefined : "true" })
					.value(model.draft)
					.on("input", ({ value }) => CustomerCardMessage.UpdatedNote({ body: value }))
					.on("keydown", ({ key, meta, ctrl }) => (key === "Enter" && (meta || ctrl) ? CustomerCardMessage.RequestedSaveNote() : undefined), { preventDefault: true }),
				model.error !== null && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(model.error),
				h.div.attrs(sx(styles.formRow)).children(
					h.p.attrs(sx(styles.hint)).children("⌘Enter to save"),
					Button(h, { size: "sm", tone: "primary", type: "submit" }).attrs({ "aria-busy": model.saving ? "true" : undefined }).children(model.saving ? "Saving…" : "Add note"),
				),
			),
			notes.length > 0 && h.ul.attrs(sx(styles.list, styles.column)).children(notes.map((note) => h.li.key(note.id).attrs(sx(styles.note)).children(
				h.p.attrs(sx(styles.noteBody)).children(note.body),
				h.p.attrs(sx(styles.noteMeta)).children(`${note.author} · ${since(note.at, now)}`),
			))),
		)
		return h.article.attrs({ "aria-labelledby": titleId, ...sx(styles.root, wide && styles.wide) }).children(about, h.div.attrs(sx(styles.column)).children(noteList))
	},
})

const ActivityList = <M>(h: Html.H<M>, activity: ReadonlyArray<Activity>, now: string) =>
	h.section.attrs(sx(styles.section)).children(
		h.h3.attrs(sx(styles.title)).children("Activity"),
		h.ol.attrs(sx(styles.list)).children(activity.slice(0, 8).map((item) => h.li.key(item.id).attrs(sx(styles.event)).children(
			h.span.attrs({ "aria-hidden": "true", ...sx(styles.eventIcon, item.kind === "failed" && styles.failed) }).children(FrameIcon(h, kindIcon[item.kind], 13)),
			h.p.attrs(sx(styles.eventText)).children(item.text, h.time.attrs({ datetime: item.at, ...sx(styles.eventTime) }).children(since(item.at, now))),
		))),
	)

/** What the side panel says before an account is picked. */
export const NoCustomer = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.root)).children(EmptyState(h, { heading: "h2", icon: "◎", title: "No account picked", hint: "Pick an account in the sidebar, a card or the table to see its details here." }))

export const CustomerCard = CustomerCardNoDeps.pipe(Component.provide(Layer.mergeAll(GetCustomer.layer, AddNote.layer).pipe(Layer.provide(DashboardLive))))
