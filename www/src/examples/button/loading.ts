import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { Button } from "../../../../src/Button.ts"

const Message = UiSchema.TaggedEnum({
	ClickedPublish: {},
	CompletedPublish: {},
})

// stands in for the app's request to its server
const Publish = Command.make("Example.Publish", {}, () =>
	Effect.sleep("1500 millis").pipe(Effect.as(Message.CompletedPublish())))

export const PublishButton = Html.component({
	name: "PublishButton",
	model: Schema.Struct({ state: Schema.Literals(["idle", "publishing", "published"]) }),
	message: Message,
}).make({
	init: () => ({ state: "idle" }),
	update: {
		ClickedPublish: ($) => ($.model.state === "publishing" ? $.model : $.evolve({ state: "publishing" }).run(Publish.make())),
		CompletedPublish: ($) => $.evolve({ state: "published" }),
	},
	view: (h, { state }) =>
		Button(h, { tone: "primary" })
			.attrs({ "aria-busy": state === "publishing" ? "true" : undefined })
			.disabled(state === "publishing")
			.on("click", Message.ClickedPublish())
			.children(state === "publishing" ? "Publishing…" : state === "published" ? "Published" : "Publish changes"),
})

export const example = {
	title: "Loading",
	description: "While the request runs the button is disabled, says what it's doing and marks itself busy.",
	order: 3,
}
