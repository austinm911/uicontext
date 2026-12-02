import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { ComputerPreview } from "../../../../src/kit/Computer.ts"
import { sx } from "../../../../src/Sx.ts"
import { screen } from "./screen.ts"

export const example = {
	title: "Screen beside a conversation",
	description: "The agent's screen as a thumbnail with a live dot. When it needs you, it says why; Take over, then Hand back.",
	order: 4,
}

const Control = Schema.Literals(["agent", "offered", "person"])
const Message = UiSchema.TaggedEnum({ ClickedTakeOver: {}, ClickedHandBack: {}, CompletedControl: { control: Control } })

// Stands in for the app handing the machine over.
const HandOver = Command.make("HandOverPreview", { args: { control: Control } }, ({ control }) =>
	Effect.sleep("400 millis").pipe(Effect.as(Message.CompletedControl({ control }))))

const styles = stylex.create({ panel: { width: "min(100%, 20rem)" } })

export const ScreenPreview = Html.component({
	name: "ScreenPreview",
	model: Schema.Struct({ control: Control, busy: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ control: "offered" as const, busy: false }),
	update: {
		ClickedTakeOver: ($) => $.evolve({ busy: true }).run(HandOver.make({ control: "person" })),
		ClickedHandBack: ($) => $.evolve({ busy: true }).run(HandOver.make({ control: "agent" })),
		CompletedControl: ($, { control }) => $.evolve({ control, busy: false }),
	},
	view: (h, model) => h.div.attrs(sx(styles.panel)).children(ComputerPreview(h, {
		src: screen(model.control !== "agent"), label: "Vendor Bills' screen", live: model.control === "agent", control: model.control,
		note: "The portal wants the code sent to your phone. Take over to enter it; I'll wait.",
		onTakeOver: Message.ClickedTakeOver(), onHandBack: Message.ClickedHandBack(), busy: model.busy,
	})),
})
