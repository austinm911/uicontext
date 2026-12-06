import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Address, AddressInput } from "../../../../src/AddressInput.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 34rem)" } })

const cases = [
	// a street name with nowhere to break, a long second line, a postcode that doesn't fit
	{
		key: "de",
		label: "Registered office of Northwind Industriebeteiligungs- und Verwaltungsgesellschaft mbH",
		value: { country: "DE", line1: "Bürgermeister-Smidt-Straße-Nordwesthafenzufahrtsweg 1284", line2: "Gebäude C, 14. Obergeschoss, Raum 1408 (Empfang über Hintereingang)", city: "Frankfurt am Main", region: "", postal: "6031" },
	},
	// a country with no format of its own, in Arabic
	{
		key: "sa",
		label: "عنوان الشحن",
		value: { country: "SA", line1: "شارع الأمير محمد بن عبدالعزيز، حي العليا", line2: "", city: "الرياض", region: "منطقة الرياض", postal: "12211" },
	},
	// postcode first, in Japanese
	{
		key: "jp",
		label: "Billing address",
		value: { country: "JP", line1: "千代田1-1", line2: "皇居外苑ビルディング 27階", city: "千代田区", region: "東京都", postal: "100-0001" },
	},
]

const Message = UiSchema.TaggedEnum({ Changed: { key: Schema.String, value: Address } })

// a long legend, a street with no spaces, a postcode that doesn't fit, Arabic, Japanese
export const AddressInputWorstCase = Html.component({
	name: "AddressInputWorstCase",
	model: Schema.Struct({ addresses: Schema.Record(Schema.String, Address) }),
	message: Message,
}).make({
	init: () => ({ addresses: Object.fromEntries(cases.map((c) => [c.key, c.value])) }),
	update: { Changed: ($, { key, value }) => $.evolve({ addresses: { ...$.model.addresses, [key]: value } }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			cases.map((c) =>
				h.div.key(c.key).children(
					AddressInput(h, {
						key: c.key,
						props: { id: `worst-${c.key}`, label: c.label, value: model.addresses[c.key] ?? c.value, locale: "en-US" },
						onEmit: only({ RequestedChange: ({ value }) => Message.Changed({ key: c.key, value }) }),
					}),
				)),
		),
})

export const example = { title: "Worst case" }
