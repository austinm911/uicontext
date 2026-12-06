import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { accepted, Outcome, pending, refused } from "../../../../src/domain/Outcome.ts"
import { AgentCreate } from "../../../../src/AgentCreate.ts"
import { Persona } from "../../../../src/Persona.ts"
import { sx, liveRegion } from "../../../../src/Sx.ts"
import { color, font } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Make an agent",
	description: "Pick a color and a shape and the face changes with you; a suggestion fills in the face, the name and its first job. Try the name Inbox, which is taken.",
	order: 1,
	stage: "fill",
}

const Message = UiSchema.TaggedEnum({
	SubmittedAgent: { name: Schema.String, persona: Persona, job: Schema.optional(Schema.String) },
	CompletedCreate: { name: Schema.String, taken: Schema.Boolean },
})

// Stands in for the server making the agent: a moment, then yes, or no when the name is taken.
const Create = Command.make("CreateSampleAgent", { args: { name: Schema.String } }, ({ name }) =>
	Effect.sleep("600 millis").pipe(Effect.as(Message.CompletedCreate({ name, taken: name.toLowerCase() === "inbox" }))))

const styles = stylex.create({ made: { margin: 0, color: color.muted, fontSize: font.sm, textAlign: "center" } })

export const MakeAnAgent = Html.component({
	name: "MakeAnAgent",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome), made: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ outcome: null, made: null }),
	update: {
		SubmittedAgent: ($, { name }) => $.evolve({ outcome: pending("create") }).run(Create.make({ name })),
		CompletedCreate: ($, { name, taken }) => taken
			? $.evolve({ outcome: refused("create", `You already have an agent called ${name}.`) })
			: $.evolve({ outcome: accepted("create"), made: name }),
	},
	view: (h, model) => h.div.children(
		h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.made) }).children(model.made !== null ? `${model.made} is ready. It opens in its conversation.` : null),
		AgentCreate(h, {
			props: {
				agentId: "agent-create-demo",
				outcome: model.outcome,
				suggestions: [
					{ id: "night-shift", name: "Night Shift", job: "Works overnight and preps your morning digest.", persona: { shape: "hexagon", color: "orange" } },
					{ id: "inbox-triage", name: "Inbox Triage", job: "Sorts your email and drafts replies in your voice.", persona: { shape: "cloud", color: "pink" } },
				],
			},
			onEmit: { RequestedSubmit: ({ name, persona, job }) => Message.SubmittedAgent({ name, persona, ...(job === undefined ? {} : { job }) }) },
		}),
	),
})
