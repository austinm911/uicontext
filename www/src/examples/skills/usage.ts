import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type Skill, SkillLibrary } from "../../../../src/Skills.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	SavedSkill: { skill: Schema.NullOr(Schema.String), name: Schema.String, description: Schema.String, body: Schema.String },
	EnabledSkill: { skill: Schema.String, on: Schema.Boolean },
})

// your app stores the skills; the library asks for each change
export const AgentSkills = (h: Html.H<typeof Message.Type>, skills: ReadonlyArray<Skill>) =>
	SkillLibrary(h, {
		props: { id: "forge", label: "Skills", skills, can: ["create", "edit", "enable"] },
		onEmit: only({
			RequestedSave: ({ skill, name, description, body }) => Message.SavedSkill({ skill, name, description, body }),
			RequestedEnable: ({ skill, on }) => Message.EnabledSkill({ skill, on }),
		}),
	})
