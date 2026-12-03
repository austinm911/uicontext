import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { Checkbox } from "../../../../Checkbox.ts"
import { FormField, Input, Select } from "../../../../FormControls.ts"
import { FieldGrid, fullRow } from "../../../../forms/FormLayout.ts"
import { FormWizard, goToStep, nextStep, previousStep, startWizard, stepHeadingId, WizardReview, WizardState } from "../../../../forms/Wizard.ts"
import { Empty } from "../../../../kit/States.ts"
import { RadioGroup } from "../../../../RadioGroup.ts"
import { Skeleton, SkeletonGroup } from "../../../../Skeleton.ts"
import type { Step } from "../../../../Stepper.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, radius, space } from "../../../../tokens.stylex.ts"
import { BagLines, Summary } from "../../components/Bag.ts"
import { linkButton } from "../../components/Bits.ts"
import { FocusById } from "../../components/mounts.ts"
import {
	type AddressField, addressLines, addressProblems, arrival, countries, countryOf, deliveryOptions, emailProblem, emptyAddress, itemCount, money, moneyExact, normalizePostal, subtotalOf, totalsOf,
} from "../../domain/Shop.ts"
import { AccountTag, Address, Cart, CartTag, CatalogTag, OrdersTag } from "../../domain/Store.ts"
import { ListAddresses } from "../../queries/ListAddresses.ts"
import { collectionHref, href, StoreRoute } from "../../routes.ts"
import { Store, StoreLive } from "../../services/Store.ts"
import { ShopPageEvents } from "../HomePage.ts"

// `/checkout`: contact, then where it goes (the fields follow the country: a state and ZIP code in
// the US, a prefecture and postal code in Japan, no region in the UK), then how fast, then payment,
// then a review. Each step checks only its own fields before Continue. Payment belongs to your
// provider: the step leaves a box for its hosted fields, and the page never says a card was
// charged; the order is placed and the provider confirms the payment. The order summary sits beside
// the steps, or folds above them on a phone.

const steps: ReadonlyArray<Step> = [
	{ id: "contact", title: "Contact" },
	{ id: "shipping", title: "Shipping address" },
	{ id: "delivery", title: "Delivery" },
	{ id: "payment", title: "Payment" },
	{ id: "review", title: "Review" },
]

/** The element your payment provider mounts its card fields into. */
export const PAYMENT_ELEMENT_ID = "payment-element"

export const CheckoutPageMessage = UiSchema.TaggedEnum({
	UpdatedEmail: { email: Schema.String },
	ToggledMarketing: { checked: Schema.Boolean },
	UpdatedAddress: { field: Schema.Literals(["name", "line1", "line2", "city", "region", "postal", "phone"]), value: Schema.String },
	PickedCountry: { country: Schema.String },
	PickedSavedAddress: { id: Schema.String },
	BlurredField: { field: Schema.String },
	PickedDelivery: { delivery: Schema.String },
	SubmittedStep: {},
	ClickedBack: {},
	PickedStep: { step: Schema.String },
	SucceededPlaceOrder: { id: Schema.String },
	FailedPlaceOrder: { reason: Schema.String },
})

export class PlaceOrderCommand extends Command.Service<PlaceOrderCommand>()("store/PlaceOrder", {
	args: { email: Schema.String, address: Address, delivery: Schema.String, marketing: Schema.Boolean },
	success: CheckoutPageMessage,
	invalidates: () => [CartTag, OrdersTag, AccountTag, CatalogTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => (input) =>
		store.placeOrder(input).pipe(Effect.match({
			onSuccess: (order) => CheckoutPageMessage.SucceededPlaceOrder({ id: order.id }),
			onFailure: ({ reason }) => CheckoutPageMessage.FailedPlaceOrder({ reason }),
		}))))
}

const CheckoutModel = Schema.Struct({
	wizard: WizardState,
	email: Schema.String,
	marketing: Schema.Boolean,
	address: Address,
	delivery: Schema.String,
	/** fields left at least once: their errors show from then on */
	touched: Schema.Array(Schema.String),
	/** steps whose Continue was pressed: every error of the step shows */
	tried: Schema.Array(Schema.String),
	placing: Schema.Boolean,
	placeError: Schema.NullOr(Schema.String),
})
type CheckoutModel = typeof CheckoutModel.Type

const problemsOf = (model: CheckoutModel) => ({ email: emailProblem(model.email), ...addressProblems(model.address) })
const stepFields: Record<string, ReadonlyArray<string>> = { contact: ["email"], shipping: ["name", "line1", "city", "region", "postal", "phone"], delivery: [], payment: [], review: [] }
const stepOf = (field: string) => (field === "email" ? "contact" : "shipping")
const shows = (model: CheckoutModel, field: string) => model.touched.includes(field) || model.tried.includes(stepOf(field))

const CheckoutAgent = Agent.contract({
	component: "CheckoutPage",
	message: CheckoutPageMessage,
	id: () => "storefront-checkout",
	label: () => "Checkout",
	snapshot: {
		schema: Schema.Struct({ step: Schema.String, country: Schema.String, delivery: Schema.String }),
		from: (model: CheckoutModel) => ({ step: model.wizard.step, country: model.address.country, delivery: model.delivery }),
	},
	actions: {
		UpdatedEmail: { description: "Fill in the email" },
		UpdatedAddress: { description: "Fill in a field of the shipping address: name, line1, line2, city, region, postal or phone" },
		PickedCountry: { description: "Pick the shipping country by ISO code: US, CA, GB, DE, AU, JP or IE" },
		PickedDelivery: { description: "Pick standard or express delivery" },
		SubmittedStep: { description: "Continue to the next step; on the review step, place the order" },
	},
})

const wide = "@container (min-width: 960px)"
const styles = stylex.create({
	page: { containerType: "inline-size", inlineSize: "100%", maxInlineSize: 1160, marginInline: "auto", boxSizing: "border-box", paddingInline: { default: space.lg, "@container (min-width: 600px)": 40 }, paddingBlockStart: space.xxl },
	title: { margin: 0, marginBlockEnd: space.xl, fontSize: { default: 26, [wide]: 32 }, fontWeight: 650, letterSpacing: "-0.03em" },
	layout: { display: "grid", gridTemplateColumns: { default: "minmax(0, 1fr)", [wide]: "minmax(0, 1fr) 380px" }, gap: { default: space.xl, [wide]: 56 }, alignItems: "start" },
	side: { display: { default: "none", [wide]: "grid" }, gap: space.xl, padding: space.xl, borderRadius: radius.xl, backgroundColor: color.panel, borderWidth: 1, borderStyle: "solid", borderColor: color.line, position: "sticky", insetBlockStart: 84 },
	fold: { display: { default: "block", [wide]: "none" }, borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line, backgroundColor: color.panel },
	foldSummary: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: space.md, minBlockSize: 52, paddingInline: space.lg, cursor: "pointer", listStyle: "none", fontWeight: 500,
		"::-webkit-details-marker": { display: "none" }, outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, borderRadius: radius.lg },
	foldTotal: { fontVariantNumeric: "tabular-nums", fontWeight: 600 },
	foldBody: { display: "grid", gap: space.lg, paddingInline: space.lg, paddingBlockEnd: space.lg },
	sideTitle: { margin: 0, fontSize: font.base, fontWeight: 600 },
	stack: { display: "grid", gap: space.xl },
	saved: { display: "grid", gap: space.sm },
	slot: {
		display: "grid", placeItems: "center", minBlockSize: 160, padding: space.xl, borderRadius: radius.lg, textAlign: "center",
		borderWidth: 1, borderStyle: "dashed", borderColor: color.lineStrong, backgroundColor: color.raised, color: color.muted, fontSize: font.sm, lineHeight: 1.5,
	},
	slotTitle: { margin: 0, color: color.fg, fontWeight: 600, fontSize: font.sm },
	slotText: { margin: 0, maxInlineSize: "44ch" },
	note: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
	error: { margin: 0, padding: space.lg, borderRadius: radius.md, backgroundColor: `color-mix(in srgb, ${color.danger} 9%, ${color.panel})`, color: color.danger, fontSize: font.sm, display: "grid", gap: space.sm },
	errorLink: { color: "inherit", fontWeight: 600 },
	loading: { display: "grid", gap: space.lg },
	block: { blockSize: 56 },
})

export const CheckoutPageNoDeps = Html.component({
	name: "CheckoutPage",
	props: Schema.Struct({ cart: Schema.NullOr(Cart), busy: Schema.Boolean, now: Schema.String }),
	model: CheckoutModel,
	message: CheckoutPageMessage,
	events: ShopPageEvents,
	queries: { addresses: { query: ListAddresses, args: () => ({}) } },
	restore: (model) => ({ ...model, placing: false }),
}).make({
	init: () => ({ wizard: startWizard(steps), email: "", marketing: false, address: emptyAddress("US"), delivery: "standard", touched: [], tried: [], placing: false, placeError: null }),
	subscriptions: ($) => [CheckoutAgent($)],
	update: {
		UpdatedEmail: ($, { email }) => $.evolve({ email }),
		ToggledMarketing: ($, { checked }) => $.evolve({ marketing: checked }),
		UpdatedAddress: ($, { field, value }) => $.evolve({ address: (a) => ({ ...a, [field]: value }) }),
		// a new country has its own regions and postal format: what was typed for the old one goes
		PickedCountry: ($, { country }) => $.evolve({ address: (a) => ({ ...a, country, region: "", postal: "" }), delivery: "standard", touched: (t) => t.filter((f) => f !== "region" && f !== "postal") }),
		PickedSavedAddress: ($, { id }) => {
			const saved = AsyncResult.getOrElse($.queries.addresses, () => []).find((a) => a.id === id)
			return saved === undefined ? $.model : $.evolve({ address: saved.address, delivery: "standard" })
		},
		BlurredField: ($, { field }) => ($.model.touched.includes(field) ? $.model : $.evolve({ touched: (t) => [...t, field] })),
		PickedDelivery: ($, { delivery }) => $.evolve({ delivery }),
		SubmittedStep: ($) => {
			const step = $.model.wizard.step
			if (step === "review") {
				if ($.model.placing) return $.model
				const { email, address, delivery, marketing } = $.model
				return $.evolve({ placing: true, placeError: null })
					.run(PlaceOrderCommand.make({ email: email.trim(), address: { ...address, name: address.name.trim(), postal: normalizePostal(address.country, address.postal) }, delivery, marketing }))
			}
			const problems = problemsOf($.model)
			const first = (stepFields[step] ?? []).find((f) => problems[f as keyof typeof problems] !== undefined)
			if (first !== undefined) return $.evolve({ tried: (t) => (t.includes(step) ? t : [...t, step]) }).run(FocusById.make({ id: `checkout-${first}` }))
			return $.evolve({ wizard: nextStep(steps, $.model.wizard), placeError: null }).run(FocusById.make({ id: stepHeadingId("checkout") }))
		},
		ClickedBack: ($) => $.evolve({ wizard: previousStep(steps, $.model.wizard) }).run(FocusById.make({ id: stepHeadingId("checkout") })),
		PickedStep: ($, { step }) => $.evolve({ wizard: goToStep(steps, $.model.wizard, step) }).run(FocusById.make({ id: stepHeadingId("checkout") })),
		SucceededPlaceOrder: ($, { id }) => $.evolve({ placing: false }).run(Router.push(StoreRoute, StoreRoute.Confirmation({ params: { id } })).pipe(Command.asNoop)),
		FailedPlaceOrder: ($, { reason }) => $.evolve({ placing: false, placeError: reason }),
	},
	view: (h, model) => {
		const cart = h.props.cart
		if (cart === null) {
			return h.div.attrs(sx(styles.page)).children(
				h.h1.attrs(sx(styles.title)).children("Checkout"),
				SkeletonGroup(h, { label: "Loading checkout" }).children(h.div.attrs(sx(styles.loading)).children([0, 1, 2, 3].map((i) => Skeleton(h, { style: styles.block }).key(String(i))))),
			)
		}
		if (cart.lines.length === 0 && !model.placing) {
			return h.div.attrs(sx(styles.page)).children(
				h.h1.attrs(sx(styles.title)).children("Checkout"),
				Empty(h, { heading: "h2", title: "Your bag is empty", hint: "Add something to check out.", actions: [h.a.attrs({ href: collectionHref("all"), ...linkButton({ tone: "primary" }) }).children("Shop all")] }),
			)
		}
		const rules = countryOf(model.address.country)
		const subtotal = subtotalOf(cart.lines)
		const options = deliveryOptions(model.address.country, subtotal)
		const delivery = options.find((o) => o.id === model.delivery) ?? options[0]!
		const reached = model.wizard.done.includes("shipping")
		const promo = cart.promo !== null && cart.promo.problem === null ? cart.promo : null
		const totals = totalsOf(cart.lines, promo, reached ? delivery : null, reached ? model.address.country : null)
		const problems = problemsOf(model)
		const today = h.props.now.slice(0, 10)
		const errorOf = (field: string) => (shows(model, field) ? problems[field as keyof typeof problems] : undefined)
		const text = (field: AddressField | "line2", label: string, extra: { readonly autocomplete: string; readonly optional?: boolean; readonly full?: boolean; readonly placeholder?: string; readonly inputmode?: string }) => {
			const error = field === "line2" ? undefined : errorOf(field)
			return FormField(h, { id: `checkout-${field}`, label, ...(error === undefined ? {} : { error }), ...(extra.optional === true ? { optional: true } : { required: true }), ...(extra.full === true ? { style: fullRow } : {}) }, (attrs) =>
				Input(h, { invalid: error !== undefined }).attrs({ ...attrs, name: field, autocomplete: extra.autocomplete, ...(extra.placeholder === undefined ? {} : { placeholder: extra.placeholder }), ...(extra.inputmode === undefined ? {} : { inputmode: extra.inputmode as "numeric" }) })
					.value(model.address[field]).on("input", ({ value }) => CheckoutPageMessage.UpdatedAddress({ field, value })).on("blur", CheckoutPageMessage.BlurredField({ field })))
		}
		const region = rules.region === null ? null : (() => {
			const error = errorOf("region")
			return FormField(h, { id: "checkout-region", label: rules.region.label, required: true, ...(error === undefined ? {} : { error }) }, (attrs) =>
				Select(h, { invalid: error !== undefined }).attrs({ ...attrs, autocomplete: "address-level1" }).value(model.address.region)
					.on("change", ({ value }) => CheckoutPageMessage.UpdatedAddress({ field: "region", value })).on("blur", CheckoutPageMessage.BlurredField({ field: "region" }))
					.children(h.option.attrs({ value: "", disabled: "" }).children(`Choose a ${rules.region!.label.toLowerCase()}`), rules.region!.options.map((o) => h.option.key(o.value).attrs({ value: o.value }).children(o.label))))
		})()
		const postal = rules.postal === null ? null : text("postal", rules.postal.label, { autocomplete: "postal-code", placeholder: rules.postal.example, ...(model.address.country === "US" || model.address.country === "DE" || model.address.country === "AU" ? { inputmode: "numeric" } : {}) })
		const city = text("city", model.address.country === "GB" ? "Town or city" : model.address.country === "JP" ? "City, ward" : "City", { autocomplete: "address-level2" })
		const line1 = text("line1", model.address.country === "JP" ? "Street, block and building number" : "Address", { autocomplete: "address-line1", full: true })
		const line2 = text("line2", "Apartment, suite or floor", { autocomplete: "address-line2", optional: true, full: true })
		const addresses = AsyncResult.getOrElse(h.queries.addresses, () => [])
		const body = (() => {
			switch (model.wizard.step) {
				case "contact": return h.div.attrs(sx(styles.stack)).children(
					FormField(h, { id: "checkout-email", label: "Email", required: true, description: "For your receipt and tracking updates.", ...(errorOf("email") === undefined ? {} : { error: errorOf("email")! }) }, (attrs) =>
						Input(h, { invalid: errorOf("email") !== undefined }).attrs({ ...attrs, type: "email", autocomplete: "email", inputmode: "email", spellcheck: "false", placeholder: "you@example.com" })
							.value(model.email).on("input", ({ value }) => CheckoutPageMessage.UpdatedEmail({ email: value })).on("blur", CheckoutPageMessage.BlurredField({ field: "email" }))),
					Checkbox(h, { key: "marketing", checked: model.marketing, label: "Email me about new arrivals and sales", onToggle: (checked) => CheckoutPageMessage.ToggledMarketing({ checked }) }),
				)
				case "shipping": return h.div.attrs(sx(styles.stack)).children(
					addresses.length > 0 && FormField(h, { id: "checkout-saved", label: "Saved addresses" }, (attrs) =>
						Select(h).attrs(attrs).value("").on("change", ({ value }) => CheckoutPageMessage.PickedSavedAddress({ id: value }))
							.children(h.option.attrs({ value: "" }).children("Choose one to fill in the form"), addresses.map((a) => h.option.key(a.id).attrs({ value: a.id }).children(`${a.label}: ${a.address.line1}, ${a.address.city}`)))),
					FieldGrid(h, [
						FormField(h, { id: "checkout-country", label: "Country or region", style: fullRow }, (attrs) =>
							Select(h).attrs({ ...attrs, autocomplete: "country" }).value(model.address.country).on("change", ({ value }) => CheckoutPageMessage.PickedCountry({ country: value }))
								.children(countries.map((c) => h.option.key(c.code).attrs({ value: c.code }).children(c.name)))),
						text("name", "Full name", { autocomplete: "name", full: true }),
						// Japanese addresses read from the postal code down; the rest from the street
						...(model.address.country === "JP" ? [postal, region, city, line1, line2] : [line1, line2, city, region, postal]),
						text("phone", "Phone", { autocomplete: "tel", optional: true, inputmode: "tel", full: true }),
					]),
				)
				case "delivery": return RadioGroup(h, {
					id: "checkout-delivery", label: `Delivery to ${rules.name}`, value: delivery.id,
					options: options.map((o) => ({ value: o.id, label: `${o.label} · ${o.price === 0 || promo?.kind === "shipping" ? "Free" : money(o.price)}`, description: `Arrives ${arrival(today, o.days)}` })),
					onPick: (value) => CheckoutPageMessage.PickedDelivery({ delivery: value }),
				})
				case "payment": return h.div.attrs(sx(styles.stack)).children(
					// your provider mounts its card fields here; the shop never sees the card
					h.div.attrs({ id: PAYMENT_ELEMENT_ID, "data-payment-slot": "", ...sx(styles.slot) }).children(h.div.children(
						h.p.attrs(sx(styles.slotTitle)).children("Your payment provider’s card form goes here"),
						h.p.attrs(sx(styles.slotText)).children("Mount its hosted fields into this box. Card details go straight to the provider; this page only learns whether the payment was approved."),
					)),
					h.p.attrs(sx(styles.note)).children("The sample shop takes no payment. Continue to review the order."),
				)
				default: return h.div.attrs(sx(styles.stack)).children(
					WizardReview(h, [
						{ step: steps[0]!, rows: [{ label: "Email", value: model.email.trim() }, { label: "Updates", value: model.marketing ? "Yes" : "No" }], onEdit: CheckoutPageMessage.PickedStep({ step: "contact" }) },
						{ step: steps[1]!, rows: [{ label: "Ship to", value: addressLines(model.address).join(", ") }, ...(model.address.phone.trim() === "" ? [] : [{ label: "Phone", value: model.address.phone }])], onEdit: CheckoutPageMessage.PickedStep({ step: "shipping" }) },
						{ step: steps[2]!, rows: [{ label: delivery.label, value: `${totals.shipping === 0 ? "Free" : moneyExact(totals.shipping ?? delivery.price)}, arrives ${arrival(today, delivery.days)}` }], onEdit: CheckoutPageMessage.PickedStep({ step: "delivery" }) },
						{ step: steps[3]!, rows: [{ label: "Paid with", value: "Confirmed by your payment provider when you place the order" }], onEdit: CheckoutPageMessage.PickedStep({ step: "payment" }) },
					]),
					model.placeError !== null && h.div.attrs({ role: "alert", ...sx(styles.error) }).children(
						h.span.children(model.placeError),
						h.a.attrs({ href: href(StoreRoute.Cart()), ...sx(styles.errorLink) }).children("Review your bag"),
					),
					h.p.attrs(sx(styles.note)).children(`You’ll get a confirmation at ${model.email.trim()}. Nothing ships until the payment is approved.`),
				)
			}
		})()
		const summary = () => [
			BagLines(h, { lines: cart.lines, readOnly: true }),
			Summary(h, { totals, code: promo?.code ?? null, shippingPending: "After your address", taxPending: "After your address" }),
		]
		return h.div.attrs(sx(styles.page)).children(
			h.h1.attrs(sx(styles.title)).children("Checkout"),
			h.div.attrs(sx(styles.layout)).children(
				h.div.attrs(sx(styles.stack)).children(
					h.details.attrs(sx(styles.fold)).children(
						h.summary.attrs(sx(styles.foldSummary)).children(`Order summary · ${itemCount(cart)} ${itemCount(cart) === 1 ? "item" : "items"}`, h.span.attrs(sx(styles.foldTotal)).children(moneyExact(totals.total))),
						h.div.attrs(sx(styles.foldBody)).children(summary()),
					),
					FormWizard(h, {
						id: "checkout", steps, at: model.wizard, busy: model.placing,
						nextLabel: model.wizard.step === "review" ? (model.placing ? "Placing order…" : `Place order · ${moneyExact(totals.total)}`) : model.wizard.step === "payment" ? "Review order" : "Continue",
						onStep: (step) => CheckoutPageMessage.PickedStep({ step }), onSubmit: CheckoutPageMessage.SubmittedStep(), onBack: CheckoutPageMessage.ClickedBack(),
						children: body,
					}),
				),
				h.aside.attrs({ "aria-label": "Order summary", ...sx(styles.side) }).children(h.h2.attrs(sx(styles.sideTitle)).children("Order summary"), summary()),
			),
		)
	},
})

export const CheckoutPage = CheckoutPageNoDeps.pipe(Component.provide(Layer.mergeAll(PlaceOrderCommand.layer, ListAddresses.layer).pipe(Layer.provide(StoreLive))))
