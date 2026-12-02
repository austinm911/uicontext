import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RadioGroup } from "../../../../src/RadioGroup.ts"

const plans = [
	{ value: "free", label: "Free", description: "Up to 3 members and 250 issues." },
	{ value: "team", label: "Team", description: "Unlimited issues, cycles and guests." },
	{ value: "enterprise", label: "Enterprise", description: "Single sign-on and audit logs. Talk to sales.", disabled: true },
]

const Message = UiSchema.TaggedEnum({ PickedPlan: { value: Schema.String } })

export const PlanPicker = Html.component({
	name: "PlanPicker",
	model: Schema.Struct({ plan: Schema.String }),
	message: Message,
}).make({
	init: () => ({ plan: "team" }),
	update: { PickedPlan: ($, { value }) => $.evolve({ plan: value }) },
	view: (h, { plan }) =>
		RadioGroup(h, {
			id: "workspace-plan",
			label: "Plan",
			value: plan,
			options: plans,
			name: "plan",
			onPick: (value) => Message.PickedPlan({ value }),
		}),
})

export const example = { title: "Plans with descriptions" }
