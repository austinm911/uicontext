import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Autocomplete, type AutocompleteSuggestion } from "../../../../src/Autocomplete.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 22rem)" } })

const hard: ReadonlyArray<AutocompleteSuggestion> = [
	{ value: "long", label: "Senior Principal Staff Software Engineer, Payments Infrastructure and Fraud Prevention (EMEA)", description: "Northwind Industries Holdings · 1,284 people with this title" },
	{ value: "de", label: `Senior ${germanLabel}verantwortlicher`, description: "Deutschland" },
	{ value: "email", label: longEmail },
	{ value: "rtl", label: "مهندس برمجيات أول", description: "المملكة العربية السعودية" },
	{ value: "cjk", label: "高级软件工程师", description: "上海" },
	{ value: "emoji", label: "🦊 Senior fox wrangler" },
	{ value: "x", label: "S" },
]

// 1,284 suggestions the field filters itself
const many: ReadonlyArray<AutocompleteSuggestion> = [
	...hard,
	...Array.from({ length: 1277 }, (_, i) => ({ value: `t${i}`, label: `Senior role ${String(i + 1).padStart(4, "0")}` })),
]

const Message = UiSchema.TaggedEnum({ Changed: { key: Schema.String, value: Schema.String } })

// a long title and description, a German compound, an address with no spaces, Arabic, Chinese, emoji, one letter, 1,284 matches; and text that matches nothing
export const AutocompleteWorstCase = Html.component({
	name: "AutocompleteWorstCase",
	model: Schema.Struct({ title: Schema.String, city: Schema.String }),
	message: Message,
}).make({
	init: () => ({ title: "Senior", city: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch" }),
	update: { Changed: ($, { key, value }) => (key === "title" ? $.evolve({ title: value }) : $.evolve({ city: value })) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			Autocomplete(h, {
				key: "title",
				props: { label: "Job title", value: model.title, suggestions: many, placeholder: "e.g. Product designer" },
				onEmit: { RequestedChange: ({ value }) => Message.Changed({ key: "title", value }) },
			}),
			Autocomplete(h, {
				key: "city",
				props: {
					label: "City",
					value: model.city,
					suggestions: [{ value: "lisbon", label: "Lisbon", description: "Portugal" }],
					empty: "No towns match. Keep what you typed, or check the spelling against your postal address.",
				},
				onEmit: { RequestedChange: ({ value }) => Message.Changed({ key: "city", value }) },
			}),
		),
})

export const example = { title: "Worst case" }
