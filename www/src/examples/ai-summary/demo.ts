import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Summary, SummaryStatus } from "../../../../src/Summary.ts"
import { sx } from "../../../../src/Sx.ts"
import { sources, summary } from "./incident.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 34rem)" },
})

const words = summary.split(/(?<= )/u)

const Message = UiSchema.TaggedEnum({
	RequestedSummary: {},
	StoppedSummary: {},
	ReceivedWords: { run: Schema.Number },
})

// stands in for the model: a first token after 700ms, then a few words every 60ms
const WaitForWords = Command.make("Example.WaitForWords", { args: { run: Schema.Number, first: Schema.Boolean } }, ({ run, first }) =>
	Effect.sleep(first ? "700 millis" : "60 millis").pipe(Effect.as(Message.ReceivedWords({ run }))),
)

export const IncidentSummary = Html.component({
	name: "IncidentSummary",
	model: Schema.Struct({ status: SummaryStatus, shown: Schema.Number, run: Schema.Number, generatedAt: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ status: "idle", shown: 0, run: 0, generatedAt: null }),
	update: {
		// a new run: the old text goes once the first words arrive
		RequestedSummary: ($) =>
			$.evolve({ status: "waiting", shown: 0, run: (n) => n + 1 }).run(WaitForWords.make({ run: $.model.run + 1, first: true })),
		StoppedSummary: ($) => $.evolve({ status: "stopped" }),
		// words from an earlier run, or after Stop, are dropped
		ReceivedWords: ($, { run }) => {
			if (run !== $.model.run || ($.model.status !== "waiting" && $.model.status !== "streaming")) return $.model
			const shown = Math.min(words.length, $.model.shown + 3)
			return shown === words.length
				? $.evolve({ status: "succeeded", shown, generatedAt: "2026-12-01T11:58:00Z" })
				: $.evolve({ status: "streaming", shown }).run(WaitForWords.make({ run, first: false }))
		},
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Summary(h, {
				props: {
					id: "pay-412",
					agentId: "summary-incident",
					title: "Thread summary",
					status: model.status,
					text: words.slice(0, model.shown).join(""),
					sources: model.status === "succeeded" || model.status === "stopped" ? sources : [],
					generatedAt: model.generatedAt ?? undefined,
					now: "2026-12-01T12:00:00Z",
					usage: "Summarizes 38 comments. Uses 1 credit.",
				},
				onEmit: only({
					RequestedGenerate: () => Message.RequestedSummary(),
					RequestedRegenerate: () => Message.RequestedSummary(),
					RequestedStop: () => Message.StoppedSummary(),
				}),
			}),
		),
})

export const example = {
	title: "Generate, stop and regenerate",
	description: "Words stream in as they're written, with Stop. Numbered markers become citations, and the sources fold under the text.",
}
