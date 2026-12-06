import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { accepted, Outcome, pending } from "../../../../src/domain/Outcome.ts"
import { UsageLimit } from "../../../../src/Usage.ts"
import { sx } from "../../../../src/Sx.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 26rem)" } })

const Message = UiSchema.TaggedEnum({
	UpdatedLimit: { limit: Schema.NullOr(Schema.Number) },
	Saved: { limit: Schema.NullOr(Schema.Number) },
})

// Stands in for the app saving the limit on its server.
const SaveLimit = Command.make("SpendLimit.Save", { args: { limit: Schema.NullOr(Schema.Number) } }, ({ limit }) =>
	Effect.sleep("600 millis").pipe(Effect.as(Message.Saved({ limit }))))

export const SpendLimit = Html.component({
	name: "SpendLimit",
	model: Schema.Struct({ limit: Schema.NullOr(Schema.Number), outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ limit: 2_000, outcome: null }),
	update: {
		UpdatedLimit: ($, { limit }) => $.evolve({ outcome: pending(limit === null ? "clear" : "limit") }).run(SaveLimit.make({ limit })),
		Saved: ($, { limit }) => $.evolve({ limit, outcome: accepted(limit === null ? "clear" : "limit") }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			UsageLimit(h, {
				props: {
					agentId: "spend-limit-demo",
					label: "Monthly spend",
					used: 1_640,
					limit: model.limit,
					unit: "USD",
					period: "this month",
					resets: "Resets Dec 1",
					atLimit: "New runs wait until Dec 1. Work already running finishes.",
					can: ["edit", "clear"],
					min: 100,
					max: 50_000,
					step: 50,
					note: "A new limit applies to the next run.",
					...(model.outcome === null ? {} : { outcome: model.outcome }),
				},
				onEmit: only({
					RequestedLimit: ({ limit }) => Message.UpdatedLimit({ limit }),
					RequestedClearLimit: () => Message.UpdatedLimit({ limit: null }),
				}),
			}),
		),
})

export const example = {
	title: "A spend limit an admin sets",
	description: "Change or remove the limit; it saves, says so, and refuses a value outside the allowed range.",
	order: 1,
}
