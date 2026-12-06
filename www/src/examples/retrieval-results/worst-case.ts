import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RetrievalResults, type RetrievedChunk } from "../../../../src/RetrievalResults.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "A long question, a long file name, an unbroken URL, Japanese and Arabic passages, scores of 1 and 0, 120 more passages from 40 sources; then a search that found nothing.",
}

const query = `${longTitle}: can the customer get a refund?`

const chunks: ReadonlyArray<RetrievedChunk> = [
	{ id: "long", source: longFile, location: "page 1,284, § 14.3.2(b), footnote 7", score: 1, used: true, text: `${longTitle}. ${longTitle}. ${longTitle}. Customers whose invoices were cut off may ask for a refund of the invoice fee.` },
	{ id: "url", source: longUrl, score: 0.71, text: longUrl },
	{ id: "ja", source: "返金ポリシー.pdf", location: "3ページ", score: 0.66, text: "請求書に会社名が正しく表示されない場合、返金を申請できます。" },
	{ id: "ar", source: "سياسة الاسترداد", location: "الصفحة ٢", score: 0.42, text: "يمكن للعميل طلب استرداد رسوم الفاتورة خلال ثلاثين يومًا." },
	{ id: "zero", source: "README", score: 0, text: "x" },
	...Array.from({ length: 120 }, (_, i): RetrievedChunk => ({
		id: `more-${i}`, source: `Help center article ${(i % 40) + 1}`, location: `section ${i + 1}`, score: 0.6 - i * 0.004,
		text: "Refunds cover the price of the item. Shipping costs are not refunded once an order has been dispatched.",
	})),
]

const Message = UiSchema.TaggedEnum({ Excluded: { ids: Schema.Array(Schema.String) } })

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 48rem)" } })

export const RetrievalResultsWorstCase = Html.component({
	name: "RetrievalResultsWorstCase",
	model: Schema.Struct({ excluded: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ excluded: ["url"] }),
	update: { Excluded: ($, { ids }) => $.evolve({ excluded: ids }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			RetrievalResults(h, {
				key: "many",
				props: { id: "retrieval-worst", label: "Sources for this answer", query, chunks, cutoff: 0.7, value: model.excluded },
				onEmit: { RequestedChange: ({ value }) => Message.Excluded({ ids: value }) },
			}),
			RetrievalResults(h, { key: "none", props: { id: "retrieval-none", label: "Sources for this answer", query: "?", chunks: [] } }),
		),
})
