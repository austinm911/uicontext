import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schedule, Schema, Stream as EffectStream } from "effect"
import { Stream } from "../../../../src/kit/Stream.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "A reply as it's written",
	description: "Markdown renders as the words arrive, a half-written code block stays a code block, and Stop keeps what was written.",
	order: 1,
}

const REPLY = `The sign-in link expires after **10 minutes**, but the mail queue has taken up to 14 this week.

Raise the lifetime and keep the check that a link is used once:

\`\`\`ts
export const LINK_TTL = Duration.minutes(30)

export const isValid = (link: Link, now: Date) =>
  !link.used && now.getTime() - link.sentAt.getTime() < Duration.toMillis(LINK_TTL)
\`\`\`

Then add a test that delivers the email 20 minutes late and still signs in.`

// a few characters at a time, as a model's tokens arrive
const CHUNKS = REPLY.match(/[\s\S]{1,6}/gu) ?? []

const Message = UiSchema.TaggedEnum({
	ReceivedChunk: { index: Schema.Number },
	ClickedStop: {},
	ClickedRetry: {},
})

const Status = Schema.Literals(["waiting", "streaming", "succeeded", "stopped"])

// Stands in for the model's stream: one chunk every 40ms while the reply runs.
const tokens = (run: number) =>
	Subscription.make("reply-tokens", run, () =>
		EffectStream.fromIterable(CHUNKS.map((_, index) => index)).pipe(
			EffectStream.schedule(Schedule.spaced("40 millis")),
			EffectStream.map((index) => Message.ReceivedChunk({ index })),
		),
	)

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 36rem)" },
})

export const StreamingReply = Html.component({
	name: "StreamingReply",
	model: Schema.Struct({ status: Status, received: Schema.Number, run: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ status: "waiting" as const, received: 0, run: 1 }),
	subscriptions: ($) => ($.model.status === "waiting" || $.model.status === "streaming" ? [tokens($.model.run)] : []),
	update: {
		ReceivedChunk: ($, { index }) =>
			$.model.status === "stopped"
				? $.model
				: $.evolve({ received: index + 1, status: index + 1 >= CHUNKS.length ? "succeeded" : "streaming" }),
		ClickedStop: ($) => $.evolve({ status: "stopped" }),
		ClickedRetry: ($) => $.evolve({ status: "waiting", received: 0, run: (n) => n + 1 }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Stream(h, {
				key: "stream-demo",
				status: model.status,
				text: CHUNKS.slice(0, model.received).join(""),
				reasoning: { seconds: 4, text: "Compare the link lifetime with how long the queue takes to deliver." },
				onStop: Message.ClickedStop(),
				onRetry: Message.ClickedRetry(),
			}),
			model.status === "succeeded" &&
				Button(h, { emphasis: "ghost", size: "sm" }).on("click", Message.ClickedRetry()).children("Play again"),
		),
})
