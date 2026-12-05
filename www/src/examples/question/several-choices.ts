import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Ask } from "../../../../src/kit/Ask.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 32rem)" },
})

const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const omar: Actor = { id: "omar", name: "Omar Haddad", kind: "person" }

const Message = UiSchema.TaggedEnum({ AnsweredChannels: { value: Schema.String } })

export const SeveralChoices = Html.component({
	name: "SeveralChoices",
	model: Schema.Struct({ answer: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ answer: null }),
	update: { AnsweredChannels: ($, { value }) => $.evolve({ answer: value }) },
	view: (h, { answer }) =>
		h.div.attrs(sx(styles.frame)).children(
			Ask(h, {
				props: {
					id: "release-channels",
					actor: scout,
					question: "Where should I post the 2.14 release notes?",
					options: [
						{ value: "#releases", label: "#releases", description: "Everyone, 214 members" },
						{ value: "#support", label: "#support", description: "So the team can answer questions" },
						{ value: "changelog", label: "Public changelog", description: "Customers see it right away" },
					],
					multiple: true,
					other: "Somewhere else…",
					input: { placeholder: "#channel or a link" },
					answer: answer === null ? null : { value: answer, actor: omar },
					can: ["answer"],
				},
				onEmit: { RequestedAnswer: ({ value }) => Message.AnsweredChannels({ value }) },
			}),
		),
})

export const example = {
	title: "Several choices",
	description: "With `multiple`, the person ticks any that apply and sends them together. `other` adds a typed answer.",
	order: 2,
}
