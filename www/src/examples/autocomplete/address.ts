import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Autocomplete, AutocompleteSuggestion } from "../../../../src/Autocomplete.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 26rem)" } })

const addresses = [
	["12 Rua das Flores", "Porto, 4050-262, Portugal"],
	["12 Rue de Rivoli", "75004 Paris, France"],
	["120 Regent Street", "London W1B 5RL, United Kingdom"],
	["1200 Market Street", "San Francisco, CA 94102, USA"],
	["128 Queen Street West", "Toronto, ON M5H 2N2, Canada"],
	["12 Rosenthaler Straße", "10119 Berlin, Germany"],
	["121 Collins Street", "Melbourne VIC 3000, Australia"],
	["1 Raffles Place", "Singapore 048616"],
] as const

const Message = UiSchema.TaggedEnum({ UpdatedAddress: { value: Schema.String }, Found: { query: Schema.String, results: Schema.Array(AutocompleteSuggestion) } })

// stands in for an address API: answers after a moment, and a newer query replaces an older one
const Lookup = Command.make("Example.LookupAddress", { args: { query: Schema.String }, mode: "switch" }, ({ query }) =>
	Effect.sleep(450).pipe(
		Effect.as(
			Message.Found({
				query,
				results: addresses
					.filter(([street, place]) => `${street} ${place}`.toLowerCase().includes(query.trim().toLowerCase()))
					.map(([street, place]) => ({ value: street, label: street, description: place })),
			}),
		),
	),
)

// a checkout's street address: the app looks it up as you type
export const StreetAddress = Html.component({
	name: "StreetAddress",
	model: Schema.Struct({ value: Schema.String, results: Schema.Array(AutocompleteSuggestion), loading: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ value: "", results: [], loading: false }),
	update: {
		UpdatedAddress: ($, { value }) =>
			value.trim().length < 2 ? $.evolve({ value, results: [], loading: false }) : $.evolve({ value, loading: true }).run(Lookup.make({ query: value })),
		Found: ($, { query, results }) => (query === $.model.value ? $.evolve({ results, loading: false }) : $.model),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			Autocomplete(h, {
				key: "address",
				props: {
					label: "Street address",
					value: model.value,
					suggestions: model.results,
					remote: true,
					loading: model.loading,
					placeholder: "Start typing, e.g. 12 R",
					autocomplete: "street-address",
					empty: model.value.trim().length < 2 ? "Type two letters or more" : "No addresses match. You can still type it in full.",
				},
				onEmit: { RequestedChange: ({ value }) => Message.UpdatedAddress({ value }) },
			}),
		),
})

export const example = {
	title: "Looked up as you type",
	description: "`remote` shows the suggestions the app gives, unfiltered; `loading` says it's looking. A newer query replaces an older one.",
	order: 1,
}
