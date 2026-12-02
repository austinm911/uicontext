import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type { Step } from "../../../../src/Stepper.ts"
import { FormWizard, nextStep, type WizardState } from "../../../../src/forms/Wizard.ts"

const steps: ReadonlyArray<Step> = [
	{ id: "workspace", title: "Workspace" },
	{ id: "invite", title: "Invite teammates", optional: true },
	{ id: "review", title: "Review" },
]

// in update, on the form's submit: touch the step's fields, and move on once they pass
//   const form = Signup.touch(model.form, ["workspace"])
//   Signup.validate(form).passes(["workspace"]) ? { form, wizard: nextStep(steps, model.wizard) } : { form }
export const advance = (wizard: WizardState) => nextStep(steps, wizard)

export const Setup = <M, C extends View.Children<M>>(h: Html.H<M>, wizard: WizardState, body: C, on: { readonly submit: M; readonly back: M; readonly skip: M; readonly step: (id: string) => M }) =>
	FormWizard(h, { id: "setup", steps, at: wizard, onSubmit: on.submit, onBack: on.back, onSkip: on.skip, onStep: on.step, children: body })
