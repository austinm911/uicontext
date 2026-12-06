import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { RecordList } from "../../components/RecordList.ts"
import { localeSource } from "../../../../Locale.ts"

// `/companies`: every company in a grid, with what enrichment found and its open pipeline.
export const CompaniesPage = Html.component({
	name: "CompaniesPage",
	props: Schema.Struct({ now: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	reads: { locale: localeSource },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => RecordList(h, { props: { kind: "company" } }),
})
