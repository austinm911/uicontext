import { UiSchema } from "effect/ui"
import { Html, HtmlKeyboard } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../Button.ts"
import { isIsoDate } from "../../../dates/DateMath.ts"
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "../../../Dialog.ts"
import { FormField, Input, InputGroup, inGroup, Select } from "../../../FormControls.ts"
import { Kbd } from "../../../Kbd.ts"
import { sx } from "../../../Sx.ts"
import { color, font, space } from "../../../tokens.stylex.ts"
import { NewDeal, Stage, stages, team } from "../domain/Crm.ts"
import { DatePicker } from "../../../DatePicker.ts"

// The quick-add form for a deal: a name, its company (an existing one, or a new one made by name),
// the amount, the stage and when it should close. Mount it to open it, and stop rendering it when it
// emits `Created`'s answer or `RequestedClose`, so the next one starts empty.

const styles = stylex.create({
	form: { display: "grid" },
	body: { display: "grid", gap: space.lg },
	pair: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))", gap: space.lg },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
})

const NewDealMessage = UiSchema.TaggedEnum({
	UpdatedName: { value: Schema.String },
	UpdatedCompany: { value: Schema.String },
	UpdatedAmount: { value: Schema.String },
	PickedStage: { value: Schema.String },
	PickedOwner: { value: Schema.String },
	UpdatedCloseDate: { value: Schema.String },
	SubmittedDeal: {},
	ClosedDialog: {},
})

export const NewDealEvents = UiSchema.TaggedEnum({
	Submitted: { deal: NewDeal },
	RequestedClose: {},
})

const NewDealModel = Schema.Struct({
	name: Schema.String,
	company: Schema.String,
	amount: Schema.String,
	stage: Stage,
	owner: Schema.String,
	closeDate: Schema.String,
	tried: Schema.Boolean,
})
type NewDealModel = typeof NewDealModel.Type

/** "48,500", "$48.5k" and "48500" all read as 48500; null when blank. */
export const parseAmount = (text: string): number | null | "invalid" => {
	const clean = text.replace(/[$,\s]/gu, "").toLowerCase()
	if (clean === "") return null
	const match = /^(\d+(?:\.\d+)?)([km]?)$/u.exec(clean)
	if (match === null) return "invalid"
	const n = Number(match[1]) * (match[2] === "k" ? 1000 : match[2] === "m" ? 1_000_000 : 1)
	return Math.round(n)
}

const problems = (model: NewDealModel) => ({
	name: model.name.trim() === "" ? "Give the deal a name." : null,
	company: model.company.trim() === "" ? "Pick a company, or type a new one." : null,
	amount: parseAmount(model.amount) === "invalid" ? "Write the amount as a number, like 48,500." : null,
	closeDate: isIsoDate(model.closeDate) ? null : "Pick a close date.",
})

export const NewDealDialog = Html.component({
	name: "NewDealDialog",
	props: Schema.Struct({
		/** the column it was asked from */
		stage: Stage,
		companies: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
		/** a company to start with: the page it was opened from */
		company: Schema.optional(Schema.String),
		/** the default close date: a month out */
		closeDate: Schema.String,
		/** today, for the calendar */
		today: Schema.String,
		owner: Schema.String,
		/** the backend's refusal, said under the form */
		error: Schema.NullOr(Schema.String),
		busy: Schema.Boolean,
	}),
	model: NewDealModel,
	message: NewDealMessage,
	events: NewDealEvents,
}).make({
	init: ($) => ({
		name: "", company: $.props.companies.find((c) => c.id === $.props.company)?.name ?? "", amount: "", stage: $.props.stage,
		owner: $.props.owner, closeDate: $.props.closeDate, tried: false,
	}),
	update: {
		UpdatedName: ($, { value }) => $.evolve({ name: value }),
		UpdatedCompany: ($, { value }) => $.evolve({ company: value }),
		UpdatedAmount: ($, { value }) => $.evolve({ amount: value }),
		PickedStage: ($, { value }) => $.evolve({ stage: Schema.is(Stage)(value) ? value : $.model.stage }),
		PickedOwner: ($, { value }) => $.evolve({ owner: value }),
		UpdatedCloseDate: ($, { value }) => $.evolve({ closeDate: value }),
		ClosedDialog: ($) => $.emit(NewDealEvents.RequestedClose()),
		SubmittedDeal: ($) => {
			const m = $.model
			const found = problems(m)
			if ($.props.busy) return $.model
			if (Object.values(found).some((p) => p !== null)) return $.evolve({ tried: true })
			const typed = m.company.trim()
			const existing = $.props.companies.find((c) => c.name.toLowerCase() === typed.toLowerCase())
			const amount = parseAmount(m.amount)
			return $.evolve({ tried: true }).emit(NewDealEvents.Submitted({ deal: {
				name: m.name.trim(),
				company: existing === undefined ? { _tag: "New", name: typed } : { _tag: "Existing", id: existing.id },
				stage: m.stage,
				amount: amount === "invalid" ? null : amount,
				closeDate: m.closeDate,
				owner: m.owner,
			} }))
		},
	},
	view: (h, model) => {
		const shown = model.tried ? problems(model) : { name: null, company: null, amount: null, closeDate: null }
		const typed = model.company.trim()
		const isNew = typed !== "" && !h.props.companies.some((c) => c.name.toLowerCase() === typed.toLowerCase())
		const error = (text: string | null) => (text === null ? {} : { error: text })
		return Dialog(h, { open: true, label: "New deal", size: "md", onClose: NewDealMessage.ClosedDialog(), children: [
			h.form.attrs({ novalidate: "", ...sx(styles.form) })
				.on("submit", NewDealMessage.SubmittedDeal(), { preventDefault: true })
				.on("keydown", HtmlKeyboard.shortcuts([{ key: "Enter", mod: true, whileTyping: true, message: NewDealMessage.SubmittedDeal() }]), { preventDefault: true })
				.children(
					DialogHeader(h, { title: "New deal" }),
					DialogBody(h, [h.div.attrs(sx(styles.body)).children(
						FormField(h, { id: "new-deal-name", label: "Deal name", ...error(shown.name) }, (attrs) =>
							Input(h).attrs({ ...attrs, autofocus: "", autocomplete: "off", placeholder: "Copperline platform rollout" })
								.value(model.name).on("input", ({ value }) => NewDealMessage.UpdatedName({ value }))),
						FormField(h, { id: "new-deal-company", label: "Company", ...error(shown.company),
							...(isNew && shown.company === null ? { description: `A new company, ${typed}, will be added.` } : {}) }, (attrs) =>
							h.div.children(
								Input(h).attrs({ ...attrs, list: "new-deal-companies", autocomplete: "off", placeholder: "Search or add a company" })
									.value(model.company).on("input", ({ value }) => NewDealMessage.UpdatedCompany({ value })),
								h.datalist.attr("id", "new-deal-companies").children(h.props.companies.map((c) => h.option.key(c.id).attr("value", c.name))),
							)),
						h.div.attrs(sx(styles.pair)).children(
							FormField(h, { id: "new-deal-amount", label: "Amount", optional: true, ...error(shown.amount) }, (attrs) =>
								InputGroup(h, { start: "$" }, Input(h, { style: inGroup }).attrs({ ...attrs, inputmode: "decimal", autocomplete: "off", placeholder: "48,500" })
									.value(model.amount).on("input", ({ value }) => NewDealMessage.UpdatedAmount({ value })))),
							FormField(h, { id: "new-deal-close", label: "Expected close", ...error(shown.closeDate) }, (attrs) =>
								DatePicker(h, { key: "close", props: { label: "Expected close", hideLabel: true, value: isIsoDate(model.closeDate) ? model.closeDate : null, today: h.props.today, locale: "en-US", id: attrs.id },
									onEmit: { Picked: ({ value }) => NewDealMessage.UpdatedCloseDate({ value: value ?? "" }) } })),
						),
						h.div.attrs(sx(styles.pair)).children(
							FormField(h, { id: "new-deal-stage", label: "Stage" }, (attrs) =>
								Select(h).attrs(attrs).value(model.stage).on("change", ({ value }) => NewDealMessage.PickedStage({ value }))
									.children(stages.filter((s) => s.open).map((s) => h.option.key(s.value).attr("value", s.value).children(s.label)))),
							FormField(h, { id: "new-deal-owner", label: "Owner" }, (attrs) =>
								Select(h).attrs(attrs).value(model.owner).on("change", ({ value }) => NewDealMessage.PickedOwner({ value }))
									.children(team.map((t) => h.option.key(t.id).attr("value", t.id).children(t.name)))),
						),
						h.props.error !== null && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(h.props.error),
					)]),
					DialogFooter(h, [
						Button(h).on("click", NewDealMessage.ClosedDialog()).children("Cancel"),
						Button(h, { tone: "primary", type: "submit" }).attrs({ "aria-keyshortcuts": "Meta+Enter Control+Enter", "aria-busy": h.props.busy ? "true" : undefined })
							.children(h.props.busy ? "Adding…" : "Add deal", Kbd(h, "mod+enter", { size: "sm", tone: "inherit" })),
					]),
				),
		] })
	},
})
