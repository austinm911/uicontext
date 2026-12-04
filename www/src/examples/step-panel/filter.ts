import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { encodeConditions, StepPanel } from "../../../../src/kit/StepPanel.ts"
import { sx } from "../../../../src/Sx.ts"
import { catalog, formData, operators } from "../_shared/automation.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)" } })

const Message = UiSchema.TaggedEnum({ SetConditions: { value: Schema.String } })

export const OnlyBigCompanies = Html.component({
	name: "OnlyBigCompanies",
	model: Schema.String,
	message: Message,
}).make({
	init: () =>
		encodeConditions({
			match: "all",
			rules: [
				{ left: "{{form.company_size}}", op: "gt", right: "200" },
				{ left: "{{form.work_email}}", op: "exists", right: "" },
			],
			or: [[{ left: "{{form.company}}", op: "contains", right: "Health" }]],
		}),
	update: { SetConditions: (_$, { value }) => value },
	view: (h, conditions) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPanel(h, {
				key: "filter",
				props: {
					id: "filter",
					agentId: "step:mapper-filter",
					title: "2. Only big companies",
					app: { value: "filter", options: [] },
					event: { value: "only-if", options: [] },
					catalog: { apps: catalog, for: "action" },
					fields: [{ id: "conditions", label: "Only continue if", kind: "conditions", required: true, value: conditions, operators }],
					data: formData.slice(0, 1),
					can: ["change"],
				},
				onEmit: {
					RequestedField: ({ value }) => Message.SetConditions({ value }),
					RequestedAppEvent: () => undefined,
					RequestedApp: () => undefined,
					RequestedEvent: () => undefined,
					RequestedAccount: () => undefined,
					RequestedConnect: () => undefined,
					RequestedOptions: () => undefined,
					RequestedSample: () => undefined,
					RequestedRename: () => undefined,
					RequestedTest: () => undefined,
					RequestedContinue: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Filter conditions",
	description: "A filter or a path takes rules: data, a comparison and a value. Rules in a group must all hold; any one \"or\" group is enough. The panel says them back in a sentence and checks each against the sample data.",
	order: 2,
}
