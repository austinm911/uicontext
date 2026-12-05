import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type Outcome } from "../../../../src/domain/Outcome.ts"
import { AgentCreate } from "../../../../src/kit/AgentCreate.ts"
import { Persona } from "../../../../src/kit/Persona.ts"

const Message = UiSchema.TaggedEnum({ SubmittedAgent: { name: Schema.String, persona: Persona, job: Schema.optional(Schema.String) } })

// the pane keeps its draft; you make the agent, then pass back how it went as `outcome`
export const NewAgent = (h: Html.H<typeof Message.Type>, outcome: Outcome | null) =>
	AgentCreate(h, {
		props: {
			suggestions: [{ id: "night-shift", name: "Night Shift", job: "Works overnight and preps your morning digest.", persona: { shape: "hexagon", color: "orange" } }],
			outcome,
		},
		onEmit: { RequestedSubmit: ({ name, persona, job }) => Message.SubmittedAgent({ name, persona, ...(job === undefined ? {} : { job }) }) },
	})
