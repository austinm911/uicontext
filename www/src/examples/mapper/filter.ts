import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { encodeConditions, StepConfigurator } from "../../../../src/kit/Mapper.ts"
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
		}),
	update: { SetConditions: (_$, { value }) => value },
	view: (h, conditions) =>
		h.div.attrs(sx(styles.frame)).children(
			StepConfigurator(h, {
				key: "filter",
				props: {
					id: "filter",
					agentId: "step:mapper-filter",
					title: "2. Only big companies",
					app: { value: "filter", options: [] },
					event: { value: "only-if", options: [] },
					catalog: { apps: catalog, for: "action" },
					fields: [{ id: "conditions", label: "Conditions", kind: "conditions", required: true, value: conditions, operators }],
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
				},
			}),
		),
})

export const example = {
	title: "Filter conditions",
	description: "A filter or a path takes rules: data, a comparison and a value, joined by all or any.",
	order: 2,
}
