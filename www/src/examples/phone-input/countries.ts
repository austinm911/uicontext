import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FormField } from "../../../../src/FormControls.ts"
import { PhoneInput } from "../../../../src/PhoneInput.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ grid: { display: "grid", gap: space.lg, inlineSize: "min(100%, 24rem)" } })

// a shop that ships to a few countries offers only those, and fills in a saved number
export const ShippingContact = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		FormField(h, { id: "ship-phone", label: "Phone for the courier", description: "Only for delivery questions." }, (field) =>
			PhoneInput(h, { key: "ship", props: { field, value: "+4915123456789", countries: ["DE", "AT", "CH", "NL", "FR"] } })),
		FormField(h, { id: "ship-phone-fr", label: "Phone, in French", optional: true }, (field) =>
			PhoneInput(h, { key: "ship-fr", props: { field, country: "FR", locale: "fr", countries: ["FR", "BE", "CH", "LB"] } })),
		FormField(h, { id: "ship-phone-off", label: "Office line" }, (field) =>
			PhoneInput(h, { key: "office", props: { field, value: "+12125550199", disabled: true } })),
	)

export const example = { title: "A few countries, a saved number", description: "`countries` sets which countries are offered and in what order. `locale` sets the language of their names.", order: 1 }
