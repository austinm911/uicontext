import { Command, UiSchema } from "@effect/ui"
import { Effect, Schema } from "effect"
import { speak } from "../../../../src/chat/ReadAloud.ts"

const Message = UiSchema.TaggedEnum({ CompletedReadReply: { id: Schema.String } })

// "switch": reading another reply stops this one; Command.interrupt(ReadReply) is Stop
export class ReadReply extends Command.Service<ReadReply>()("chat/ReadReply", {
	args: { id: Schema.String, text: Schema.String },
	success: Message,
	mode: "switch",
}) {
	static readonly layer = this.toLayer(({ id, text }) => Effect.as(speak(text), Message.CompletedReadReply({ id })))
}
