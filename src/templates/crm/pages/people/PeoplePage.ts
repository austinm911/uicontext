import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { RecordList } from "../../components/RecordList.ts"
import { localeSource } from "../../../../Locale.ts"

// `/people`: everyone in the book of business, the most recently in touch first.
export const PeoplePage = Html.component({
	name: "PeoplePage",
	props: Schema.Struct({ now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	reads: { locale: localeSource },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => RecordList(h, { props: { kind: "person" } }),
})
