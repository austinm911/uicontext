import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Search, type SearchResult } from "../../../../src/Search.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-case.ts"
import { worstResults } from "../_shared/worst-records.ts"

const styles = stylex.create({ box: { inlineSize: "min(100%, 34rem)" } })

// a long title, a URL and an email with nowhere to break, "x" with nothing else, Arabic and Japanese
// results, 1,284,567 matches, a German source with nowhere to break, and an answer that was refused
const results: ReadonlyArray<SearchResult> = [
	...worstResults,
	{ id: "ar", title: "سياسة استرداد الفواتير", snippet: "يجب مراجعة الفواتير المستردة قبل نهاية الربع.", source: "Pages", path: "المالية › السياسات", meta: "قبل ٣ أيام" },
	{ id: "ja", title: "請求書の会社名が切れる 🧾", source: "Issues", path: "ENG-10484", meta: "Todo" },
	{ id: "file", title: longFile, source: "Files", meta: "1,284.6 MB" },
]

const Message = UiSchema.TaggedEnum({
	RequestedSearch: { query: Schema.String, sources: Schema.Array(Schema.String) },
})

export const SearchWorstCase = Html.component({
	name: "SearchWorstCase",
	model: Schema.Struct({ query: Schema.String, sources: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ query: "invoice company name cut off northwind-industries-holdings", sources: [] }),
	update: { RequestedSearch: ($, { query, sources }) => $.evolve({ query, sources }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.box)).children(
			Search(h, {
				props: {
					query: model.query,
					results,
					status: "ready",
					total: 1_284_567,
					sources: [
						{ id: "pages", label: "Pages", count: 1_284_000 },
						{ id: "issues", label: "Issues", count: 567 },
						{ id: "de", label: germanLabel, count: 0 },
						{ id: "files", label: "Files", count: 1 },
					],
					selected: model.sources,
					answer: { status: "refused", text: "", citations: [], notice: `You can’t see every page this answer would need, such as ${longUrl}. ${longTitle}.` },
					can: ["ask"],
					recent: [longTitle, "x", "تجديد العقد"],
					agentId: "search-worst",
				},
				onEmit: only({ RequestedSearch: ({ query, sources }) => Message.RequestedSearch({ query, sources }) }),
			}),
		),
})

export const example = { title: "Worst case" }
