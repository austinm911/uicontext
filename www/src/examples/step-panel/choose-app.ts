import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { StepPanel } from "../../../../src/kit/StepPanel.ts"
import { sx } from "../../../../src/Sx.ts"
import { catalog, formData } from "../_shared/automation.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)" } })

const Message = UiSchema.TaggedEnum({ Picked: { app: Schema.String, event: Schema.String } })

export const NewStep = Html.component({
	name: "NewStep",
	model: Schema.Struct({ app: Schema.NullOr(Schema.String), event: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ app: null, event: null }),
	update: { Picked: ($, { app, event }) => ({ app, event }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPanel(h, {
				key: "new",
				props: {
					id: "new",
					agentId: "step:mapper-choose",
					title: "3. New step",
					app: { value: model.app, options: [] },
					event: { value: model.event, options: [] },
					catalog: { apps: catalog, for: "action", recent: ["chat"] },
					fields: [{ id: "message", label: "Message", kind: "long", required: true, value: "" }],
					data: formData,
					can: ["change"],
				},
				onEmit: {
					RequestedAppEvent: ({ app, event }) => Message.Picked({ app, event }),
					RequestedApp: () => undefined,
					RequestedEvent: () => undefined,
					RequestedAccount: () => undefined,
					RequestedConnect: () => undefined,
					RequestedOptions: () => undefined,
					RequestedField: () => undefined,
					RequestedSample: () => undefined,
					RequestedRename: () => undefined,
					RequestedTest: () => undefined,
					RequestedContinue: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "A new step",
	description: "A step added from the flow diagram opens the catalog first; once chosen, Change opens it again.",
	order: 1,
}
