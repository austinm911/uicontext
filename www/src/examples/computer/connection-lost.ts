import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { ComputerView } from "../../../../src/kit/Computer.ts"
import { sx } from "../../../../src/Sx.ts"
import { screen } from "./screen.ts"

export const example = {
	title: "Losing the connection",
	description:
		"The view keeps the last frame, dimmed, and says the agent is still working. Reconnect tries again; the first try fails here, the second gets through.",
	order: 2,
}

const State = Schema.Literals(["offline", "reconnecting", "live"])

const Message = UiSchema.TaggedEnum({
	RequestedReconnectComputer: {},
	CompletedReconnect: { reached: Schema.Boolean },
	ClickedDropConnection: {},
})

// Stands in for reaching the machine: a second and a half, failing the first time.
const Reconnect = Command.make("ReconnectComputer", { args: { attempt: Schema.Number } }, ({ attempt }) =>
	Effect.sleep("1500 millis").pipe(Effect.as(Message.CompletedReconnect({ reached: attempt > 1 }))),
)

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)" } })

export const ConnectionLost = Html.component({
	name: "ConnectionLost",
	model: Schema.Struct({ state: State, attempts: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ state: "offline" as const, attempts: 0 }),
	update: {
		RequestedReconnectComputer: ($) =>
			$.evolve({ state: "reconnecting", attempts: (n) => n + 1 }).run(Reconnect.make({ attempt: $.model.attempts + 1 })),
		CompletedReconnect: ($, { reached }) => $.evolve({ state: reached ? "live" : "offline" }),
		ClickedDropConnection: ($) => $.evolve({ state: "offline", attempts: 0 }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			ComputerView(h, {
				props: {
					id: "ledger-vm",
					agentId: "computer-connection-lost",
					label: "Ledger bot's browser",
					state: model.state,
					source: { _tag: "Image", src: screen(false) },
					url: "https://portal.northwind.example/invoices",
					activity: "Ledger bot is working for Grace",
					...(model.state === "offline"
						? {
								reason:
									model.attempts === 0
										? "The view lost its connection. Ledger bot keeps working."
										: "Couldn't reach the machine. Check your network and try again.",
							}
						: {}),
					control: "agent",
					can: ["take", "reconnect"],
					timeZone: "UTC",
					actions: [{ id: "drop", label: "Simulate a dropped connection" }],
				},
				onEmit: {
					RequestedTakeControl: () => undefined,
					RequestedReturnControl: () => undefined,
					RequestedStartRecording: () => undefined,
					RequestedStopRecording: () => undefined,
					RequestedAction: () => Message.ClickedDropConnection(),
					RequestedReconnect: () => Message.RequestedReconnectComputer(),
				},
			}),
		),
})
