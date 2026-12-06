import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Step } from "../../../../src/Stepper.ts"
import { FormWizard, goToStep, nextStep, previousStep, WizardReview, WizardState } from "../../../../src/forms/Wizard.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-case.ts"

// Eight steps, some with long titles and one in German with nowhere to break, at the review: one
// step skipped, one with an error, an answer left empty, 64 invitees in one line and a name in Arabic.

const steps: ReadonlyArray<Step> = [
	{ id: "entity", title: "Registered legal entity and tax residency details", description: "As it appears on official documents" },
	{ id: "notify", title: germanLabel },
	{ id: "owner", title: "Owner" },
	{ id: "billing", title: "Billing", optional: true },
	{ id: "invite", title: "Invite teammates", optional: true },
	{ id: "region", title: "Data region" },
	{ id: "x", title: "X" },
	{ id: "review", title: "Review" },
]

const invitees = Array.from({ length: 64 }, (_, i) => `teammate.${i + 1}@northwind-industries-holdings.example.com`).join(", ")

const at: WizardState = {
	step: "review",
	done: steps.filter((s) => s.id !== "review").map((s) => s.id),
	skipped: ["billing"],
}

const Message = UiSchema.TaggedEnum({ PickedStep: { id: Schema.String }, ClickedBack: {}, Submitted: {} })

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)" } })

export const FormWizardWorstCase = Html.component({
	name: "FormWizardWorstCase",
	model: Schema.Struct({ wizard: WizardState }),
	message: Message,
}).make({
	init: () => ({ wizard: at }),
	update: {
		PickedStep: ($, { id }) => $.evolve({ wizard: (wizard) => goToStep(steps, wizard, id) }),
		ClickedBack: ($) => $.evolve({ wizard: (wizard) => previousStep(steps, wizard) }),
		Submitted: ($) => $.evolve({ wizard: (wizard) => nextStep(steps, wizard) }),
	},
	view: (h, model) => {
		const edit = (id: string) => Message.PickedStep({ id })
		const reviewing = model.wizard.step === "review"
		return h.div.attrs(sx(styles.frame)).children(
			FormWizard(h, {
				id: "worst-wizard",
				steps,
				at: model.wizard,
				lead: reviewing ? "Check everything, then create the workspace." : "Nothing to fill in here in this example. Continue to go back to the review.",
				errors: ["region"],
				onStep: edit,
				onSubmit: Message.Submitted(),
				onBack: Message.ClickedBack(),
				nextLabel: reviewing ? "Create workspace and send 64 invitations" : "Continue",
				saved: "Progress saved in this browser",
				children: reviewing
					? [
							WizardReview(h, [
								{ step: steps[0]!, onEdit: edit("entity"), rows: [{ label: "Legal name", value: `${longTitle} (HRB 123456)` }, { label: "Tax ID", value: "DE999999999999999999" }] },
								{ step: steps[1]!, onEdit: edit("notify"), rows: [{ label: "E-Mail-Benachrichtigungen", value: "Alle Aktivitäten" }] },
								{ step: steps[2]!, onEdit: edit("owner"), rows: [{ label: "Name", value: "ليلى عبد الرحمن الهاشمي" }, { label: "Email", value: longEmail }, { label: "Phone", value: "" }] },
								{ step: steps[3]!, onEdit: edit("billing"), skipped: true, rows: [] },
								{ step: steps[4]!, onEdit: edit("invite"), rows: [{ label: "64 teammates", value: invitees }] },
								{ step: steps[5]!, onEdit: edit("region"), rows: [{ label: "Region", value: "" }] },
								{ step: steps[6]!, onEdit: edit("x"), rows: [{ label: "Y", value: "Z" }] },
							]),
						]
					: [],
			}),
		)
	},
})

export const example = { title: "Worst case" }
