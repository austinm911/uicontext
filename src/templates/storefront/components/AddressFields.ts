import type { Html } from "@effect/ui/html"
import { FormField, Input, Select } from "../../../FormControls.ts"
import { FieldGrid, fullRow } from "../../../forms/FormLayout.ts"
import { type AddressField, countries, countryOf } from "../domain/Shop.ts"
import type { Address } from "../domain/Store.ts"

// An address form that follows its country: a state and ZIP code in the US, a province in Canada, a
// prefecture first in Japan, a postcode and no region in the UK. Checkout and the address book both
// draw it; the caller keeps the address and decides which errors show.

export type AddressInput = Exclude<keyof Address, "country">

export interface AddressFieldsOptions<M> {
	/** the fields' ids start with it: "checkout" gives "checkout-postal" */
	readonly id: string
	readonly address: Address
	/** the errors to show now, by field */
	readonly errors: Partial<Record<AddressField, string>>
	readonly onInput: (field: AddressInput, value: string) => M
	readonly onCountry: (country: string) => M
	/** a field was left: for a form that shows an error once its field is left */
	readonly onBlur?: (field: AddressField) => M
}

export const AddressFields = <M>(h: Html.H<M>, options: AddressFieldsOptions<M>) => {
	const { address, id } = options
	const rules = countryOf(address.country)
	const text = (field: AddressInput, label: string, extra: { readonly autocomplete: string; readonly optional?: boolean; readonly full?: boolean; readonly placeholder?: string; readonly inputmode?: "numeric" | "tel" }) => {
		const error = field === "line2" ? undefined : options.errors[field as AddressField]
		return FormField(h, { id: `${id}-${field}`, label, ...(error === undefined ? {} : { error }), ...(extra.optional === true ? { optional: true } : { required: true }), ...(extra.full === true ? { style: fullRow } : {}) }, (attrs) =>
			Input(h, { invalid: error !== undefined }).attrs({ ...attrs, name: field, autocomplete: extra.autocomplete, ...(extra.placeholder === undefined ? {} : { placeholder: extra.placeholder }), ...(extra.inputmode === undefined ? {} : { inputmode: extra.inputmode }) })
				.value(address[field]).on("input", ({ value }) => options.onInput(field, value)).on("blur", () => options.onBlur?.(field as AddressField)))
	}
	const regionError = options.errors.region
	const region = rules.region === null ? null : FormField(h, { id: `${id}-region`, label: rules.region.label, required: true, ...(regionError === undefined ? {} : { error: regionError }) }, (attrs) =>
		Select(h, { invalid: regionError !== undefined }).attrs({ ...attrs, autocomplete: "address-level1" }).value(address.region)
			.on("change", ({ value }) => options.onInput("region", value)).on("blur", () => options.onBlur?.("region"))
			.children(h.option.attrs({ value: "", disabled: "" }).children(`Choose a ${rules.region!.label.toLowerCase()}`), rules.region!.options.map((o) => h.option.key(o.value).attrs({ value: o.value }).children(o.label))))
	const numeric = address.country === "US" || address.country === "DE" || address.country === "AU"
	const postal = rules.postal === null ? null : text("postal", rules.postal.label, { autocomplete: "postal-code", placeholder: rules.postal.example, ...(numeric ? { inputmode: "numeric" as const } : {}) })
	const city = text("city", address.country === "GB" ? "Town or city" : address.country === "JP" ? "City, ward" : "City", { autocomplete: "address-level2" })
	const line1 = text("line1", address.country === "JP" ? "Street, block and building number" : "Address", { autocomplete: "address-line1", full: true })
	const line2 = text("line2", "Apartment, suite or floor", { autocomplete: "address-line2", optional: true, full: true })
	return FieldGrid(h, [
		FormField(h, { id: `${id}-country`, label: "Country or region", style: fullRow }, (attrs) =>
			Select(h).attrs({ ...attrs, autocomplete: "country" }).value(address.country).on("change", ({ value }) => options.onCountry(value))
				.children(countries.map((c) => h.option.key(c.code).attrs({ value: c.code }).children(c.name)))),
		text("name", "Full name", { autocomplete: "name", full: true }),
		// Japanese addresses read from the postal code down; the rest from the street
		...(address.country === "JP" ? [postal, region, city, line1, line2] : [line1, line2, city, region, postal]),
		text("phone", "Phone", { autocomplete: "tel", optional: true, inputmode: "tel", full: true }),
	])
}
