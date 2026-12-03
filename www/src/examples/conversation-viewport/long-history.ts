import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { ConversationViewport } from "../../../../src/kit/ConversationViewport.ts"
import { Conversation, type ConversationMessage } from "../../../../src/kit/Conversation.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "A long session",
	description: "Four hundred messages from a day with a coding agent. It opens at the newest, and scrolling back stays smooth.",
	order: 2,
}

const grace: Actor = { id: "grace", name: "Grace Hopper", kind: "person" }
const forge: Actor = { id: "forge", name: "Forge", kind: "agent" }

const asks = [
	"Run the billing tests again.",
	"Why did `invoice.spec.ts` fail?",
	"Try the fix with the rounding helper instead.",
	"Show me the diff for `tax.ts`.",
	"Commit that with a short message.",
]
const replies = [
	"Ran 212 tests: 211 passed, 1 failed in `invoice.spec.ts`.",
	"The total rounds each line before adding VAT, so 3 lines of €0.335 come to €1.02 instead of €1.01.",
	"Done. `roundCurrency` now runs once on the total. All 212 tests pass.",
	"```diff\n- const total = lines.map(round).reduce(add)\n+ const total = round(lines.reduce(add))\n```",
	"Committed `a91f3c2`: Round invoice totals once.",
]

// 200 rounds of five kinds of exchange, two minutes apart
const messages: ReadonlyArray<ConversationMessage> = Array.from({ length: 200 }, (_, i) => {
	const minute = 8 * 60 + i * 2
	const at = (offset: number) =>
		`2026-12-01T${String(Math.floor((minute + offset) / 60) % 24).padStart(2, "0")}:${String((minute + offset) % 60).padStart(2, "0")}:00Z`
	return [
		{ id: `ask-${i}`, actor: grace, at: at(0), body: asks[i % asks.length]! },
		{ id: `reply-${i}`, actor: forge, at: at(1), body: replies[i % replies.length]! },
	]
}).flat()

const styles = stylex.create({ frame: { inlineSize: "min(100%, 38rem)" } })

export const LongSession = Html.component({ name: "LongSession", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			ConversationViewport(h, {
				props: { label: "Session with Forge", maxHeight: 420 },
				slots: { content: Conversation(h, { messages, me: grace.id, timeZone: "UTC", label: "Session messages" }) },
			}),
		),
})
