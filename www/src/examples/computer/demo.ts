import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { ComputerView } from "../../../../src/kit/Computer.ts"
import { sx } from "../../../../src/Sx.ts"
import { screen } from "./screen.ts"

export const example = {
	title: "Taking control",
	description:
		"The agent asks you to sign in. Take control, do it, then hand back. Taking over from a working agent asks first; while the app answers, the buttons wait.",
	order: 1,
}

const Control = Schema.Literals(["agent", "offered", "person"])

const Message = UiSchema.TaggedEnum({
	RequestedTakeControlComputer: {},
	RequestedReturnControlComputer: {},
	CompletedControl: { control: Control },
})

// Stands in for the app handing the machine over: half a second, then it's done.
const HandOver = Command.make("HandOverComputer", { args: { control: Control } }, ({ control }) =>
	Effect.sleep("500 millis").pipe(Effect.as(Message.CompletedControl({ control }))),
)

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)" } })

export const TakingControl = Html.component({
	name: "TakingControl",
	model: Schema.Struct({ control: Control, pending: Schema.NullOr(Control) }),
	message: Message,
}).make({
	init: () => ({ control: "offered" as const, pending: null }),
	update: {
		RequestedTakeControlComputer: ($) => $.evolve({ pending: "person" }).run(HandOver.make({ control: "person" })),
		RequestedReturnControlComputer: ($) => $.evolve({ pending: "agent" }).run(HandOver.make({ control: "agent" })),
		CompletedControl: ($, { control }) => $.evolve({ control, pending: null }),
	},
	view: (h, model) => {
		const outcome: Outcome | null =
			model.pending === null ? null : { _tag: "Pending", request: model.pending === "person" ? "take" : "return" }
		return h.div.attrs(sx(styles.frame)).children(
			ComputerView(h, {
				props: {
					id: "supplier-portal",
					agentId: "computer-taking-control",
					label: "Ledger bot's browser",
					state: "live",
					source: { _tag: "Image", src: screen(model.control !== "agent") },
					url: model.control === "agent" ? "https://portal.northwind.example/invoices" : "https://portal.northwind.example/sign-in",
					activity: model.control === "person" ? "You're driving" : "Ledger bot is working for Grace",
					control: model.control,
					...(model.control === "offered"
						? { controlNote: "Sign in to the supplier portal. I'll carry on with the October invoices when you're done." }
						: {}),
					can: ["take", "return"],
					timeZone: "UTC",
					outcome,
				},
				onEmit: {
					RequestedTakeControl: () => Message.RequestedTakeControlComputer(),
					RequestedReturnControl: () => Message.RequestedReturnControlComputer(),
					RequestedStartRecording: () => undefined,
					RequestedStopRecording: () => undefined,
					RequestedAction: () => undefined,
					RequestedReconnect: () => undefined,
				},
			}),
		)
	},
})
