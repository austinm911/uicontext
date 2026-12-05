import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Stepper } from "../../../../src/Stepper.ts"

const Message = UiSchema.TaggedEnum({ PickedStep: { id: Schema.String } })

const steps = [
	{ id: "account", title: "Account" },
	{ id: "plan", title: "Plan" },
	{ id: "payment", title: "Payment" },
]

export const SignUpSteps = (h: Html.H<typeof Message.Type>, current: string) =>
	Stepper(h, { steps, current, onCurrentChange: (id) => Message.PickedStep({ id }) })
