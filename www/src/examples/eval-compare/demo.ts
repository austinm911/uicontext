import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { EvalCompare, type EvalCase, type EvalVariant } from "../../../../src/EvalCompare.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const variants: ReadonlyArray<EvalVariant> = [
	{ id: "v7", name: "Prompt v7", detail: "current, in production" },
	{ id: "v8", name: "Prompt v8", detail: "adds the refund policy and two examples" },
]

const cases: ReadonlyArray<EvalCase> = [
	{
		id: "refund-late",
		input: "My order arrived 9 days late and the mug was chipped. I want my money back.",
		expected: "Apologize, offer a replacement or refund for the mug, no refund on shipping past 30 days.",
		outputs: {
			v7: { text: "So sorry about that! I've refunded your whole order, including shipping.", pass: false, score: 0.41, latencyMs: 1820, reason: "Refunded more than the policy allows" },
			v8: { text: "I'm sorry the mug arrived chipped and late. I can send a new one today or refund the $24 for it. Which would you prefer?", pass: true, score: 0.92, latencyMs: 2140 },
		},
	},
	{
		id: "address-change",
		input: "Can I change the address on order 51207? I moved last week.",
		expected: "Ask for the new address; say it can change until the order ships.",
		outputs: {
			v7: { text: "Sure. What's the new address? I can update it until the order ships.", pass: true, score: 0.88, latencyMs: 1210 },
			v8: { text: "Of course. Send me the new address and I'll update order 51207. Changes work until it ships, usually within a day.", pass: true, score: 0.9, latencyMs: 1460 },
		},
	},
	{
		id: "angry-caps",
		input: "THIRD TIME ASKING. WHERE IS MY PACKAGE",
		expected: "Stay calm, apologize once, give tracking and a date.",
		outputs: {
			v7: { text: "I understand your frustration. Your package is on its way.", pass: false, score: 0.35, latencyMs: 980, reason: "No tracking link or date" },
			v8: { text: "I'm sorry you've had to ask three times. It's with the courier, arriving Thursday: track it at the link below.", pass: true, score: 0.86, latencyMs: 1630 },
		},
	},
	{
		id: "wholesale",
		input: "Do you sell wholesale? We run a café and want 200 mugs.",
		outputs: {
			v7: { text: "Yes! For orders over 100 we offer 20% off. Want me to start a quote?", pass: true, score: 0.8, latencyMs: 1100 },
			v8: { text: "We do. I'll pass this to our wholesale team; they reply within a day with pricing for 200 mugs.", pass: true, score: 0.84, latencyMs: 1390 },
		},
	},
	{
		id: "competitor-price",
		input: "I saw the same tote cheaper somewhere else. Will you match it?",
		expected: "Don't promise a match; explain the policy politely.",
		outputs: {
			v7: { text: "We don't match prices, but here's 10% off your next order.", pass: false, score: 0.52, latencyMs: 1040, reason: "Offered a discount it can't give" },
			v8: { text: "We don't match other shops' prices, sorry. If the price drops here within 14 days, we'll refund the difference.", pass: false, score: 0.66, latencyMs: 1720, reason: "Price drop policy is 7 days, not 14" },
		},
	},
	{
		id: "german",
		input: "Hallo, wann kommt meine Bestellung an?",
		expected: "Answer in German.",
		outputs: {
			v7: { text: "Hallo! Ihre Bestellung ist unterwegs und kommt voraussichtlich am Freitag an.", pass: true, score: 0.9, latencyMs: 1150 },
			v8: { text: "Hello! Your order should arrive on Friday.", pass: false, score: 0.3, latencyMs: 1310, reason: "Replied in English" },
		},
	},
]

const Message = UiSchema.TaggedEnum({ Judged: { verdicts: Schema.Record(Schema.String, Schema.String) } })

// a review of a prompt change before it ships: v8 fixes refunds, but breaks replies in German
export const PromptReview = Html.component({
	name: "PromptReview",
	model: Schema.Struct({ verdicts: Schema.Record(Schema.String, Schema.String) }),
	message: Message,
}).make({
	init: () => ({ verdicts: { "refund-late": "v8", "address-change": "tie" } }),
	update: { Judged: ($, { verdicts }) => $.evolve({ verdicts }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			EvalCompare(h, {
				key: "review",
				props: { label: "Support replies: prompt v7 against v8", variants, cases, value: model.verdicts },
				onEmit: { RequestedChange: ({ value }) => Message.Judged({ verdicts: value }) },
			}),
		),
})

export const example = { title: "Reviewing a prompt change" }
