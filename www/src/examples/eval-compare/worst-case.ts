import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EvalCompare, type EvalCase, type EvalVariant } from "../../../../src/EvalCompare.ts"
import { sx } from "../../../../src/Sx.ts"
import { longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "Three versions with long names, a long input, an unbroken URL, Japanese and Arabic, a missing answer, an answer with no checks, and 200 more cases.",
}

const variants: ReadonlyArray<EvalVariant> = [
	{ id: "a", name: "Prompt v12 with the refund policy, two examples and the escalation rules", detail: "Quill 4 Extended Reasoning (1M context, preview), temperature 0.2" },
	{ id: "b", name: "B" },
	{ id: "c", name: "プロンプト v13", detail: "例を三つ追加" },
]

const handPicked: ReadonlyArray<EvalCase> = [
	{
		id: "invoice-parenthetical-registration-number-cut-off",
		input: `${longTitle}. ${longTitle}. Here's the link: ${longUrl}`,
		expected: "Acknowledge the bug, give the workaround (export as CSV), and say a fix ships this week.",
		outputs: {
			a: { text: "Sorry about that. Until the fix ships on Thursday, export the invoice as CSV and the full name comes through.", pass: true, score: 1, latencyMs: 98_400 },
			b: { text: longUrl, pass: false, score: 0, latencyMs: 12, reason: "Answered with a link and nothing else, which leaves the customer to work out the problem and the workaround by themselves" },
		},
	},
	{
		id: "ja",
		input: "注文した商品がまだ届きません。いつ届きますか？",
		expected: "日本語で答える。",
		outputs: {
			a: { text: "ご不便をおかけして申し訳ありません。木曜日に届く予定です。", pass: true, score: 0.94, latencyMs: 1_310 },
			b: { text: "Your order arrives Thursday." },
			c: { text: "申し訳ありません。追跡リンクをお送りします。", pass: true, score: 0.88, latencyMs: 1_820 },
		},
	},
	{
		id: "ar",
		input: "أين طلبي؟ لقد مر أسبوعان.",
		outputs: {
			a: { text: "نعتذر عن التأخير. سيصل طلبك يوم الخميس.", pass: true, score: 0.9, latencyMs: 1_150 },
			b: { text: "😀", pass: false, score: 0.01, latencyMs: 400, reason: "Not an answer" },
			c: { text: "نعتذر. إليك رابط التتبع.", pass: true, score: 0.86, latencyMs: 1_640 },
		},
	},
]

const more: ReadonlyArray<EvalCase> = Array.from({ length: 200 }, (_, i): EvalCase => ({
	id: `case-${i + 4}`,
	input: `Where is order ${51_207 + i}?`,
	outputs: {
		a: { text: "It's with the courier, arriving Thursday.", pass: true, score: 0.9, latencyMs: 1_200 },
		b: { text: "On its way.", pass: i % 3 !== 0, score: 0.6, latencyMs: 800 },
		c: { text: "Arriving Thursday; here's the tracking link.", pass: true, score: 0.92, latencyMs: 1_400 },
	},
}))

const cases = [...handPicked, ...more]

const Message = UiSchema.TaggedEnum({ Judged: { verdicts: Schema.Record(Schema.String, Schema.String) } })

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

export const EvalCompareWorstCase = Html.component({
	name: "EvalCompareWorstCase",
	model: Schema.Struct({ verdicts: Schema.Record(Schema.String, Schema.String) }),
	message: Message,
}).make({
	init: () => ({ verdicts: { "invoice-parenthetical-registration-number-cut-off": "a", ar: "tie" } }),
	update: { Judged: ($, { verdicts }) => $.evolve({ verdicts }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			EvalCompare(h, {
				key: "worst",
				props: { id: "eval-worst", label: `Support replies: ${variants.map((v) => v.name).join(" against ")}`, variants, cases, value: model.verdicts, filter: "failing" },
				onEmit: { RequestedChange: ({ value }) => Message.Judged({ verdicts: value }) },
			}),
		),
})
