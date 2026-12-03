import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { StepPanel } from "../../../../src/kit/StepPanel.ts"
import { sx } from "../../../../src/Sx.ts"
import { catalog } from "../_shared/automation.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)" } })

const Message = UiSchema.TaggedEnum({ ChoseSample: { sample: Schema.String } })

export const TriggerSamples = Html.component({
	name: "TriggerSamples",
	model: Schema.String,
	message: Message,
}).make({
	init: () => "resp-118",
	update: { ChoseSample: (_$, { sample }) => sample },
	view: (h, sample) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPanel(h, {
				key: "trigger",
				props: {
					id: "form",
					agentId: "step:mapper-trigger",
					title: "1. New form response",
					app: { value: "forms", options: [] },
					event: { value: "new-response", options: [] },
					catalog: { apps: catalog, for: "trigger" },
					account: {
						label: "Forms account",
						value: "maya",
						options: [{ value: "maya", label: "maya@northwind.example", note: "Sign-in expired" }],
						reconnect: "This Forms account can’t be used: the sign-in expired on Nov 24.",
					},
					fields: [{
						id: "form", label: "Form", kind: "select", required: true, value: "inquiries",
						options: [{ value: "inquiries", label: "Website inquiries" }, { value: "cancellation", label: "Cancellation survey" }],
					}],
					test: {
						status: "succeeded",
						note: "Finds recent responses to use as sample data for later steps.",
						samples: {
							value: sample,
							options: [
								{ id: "resp-118", label: "Iris Morrow, Halcyon Health", detail: "Nov 30 · “We’d like a demo for our care team.”" },
								{ id: "resp-117", label: "Tomas Reyes, Northwind Freight", detail: "Nov 29 · No work email" },
								{ id: "resp-116", label: "Ana Lindqvist, Brightline Studio", detail: "Nov 28" },
							],
						},
					},
					can: ["test", "connect", "change"],
				},
				onEmit: {
					RequestedSample: ({ sample: next }) => Message.ChoseSample({ sample: next }),
					RequestedAppEvent: () => undefined,
					RequestedApp: () => undefined,
					RequestedEvent: () => undefined,
					RequestedAccount: () => undefined,
					RequestedConnect: () => undefined,
					RequestedOptions: () => undefined,
					RequestedField: () => undefined,
					RequestedRename: () => undefined,
					RequestedTest: () => undefined,
					RequestedContinue: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "A trigger with an expired account",
	description: "The trigger's test found records to choose a sample from; its account needs signing in again before it can run.",
	order: 3,
}
