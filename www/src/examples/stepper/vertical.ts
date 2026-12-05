import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Stepper } from "../../../../src/Stepper.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { inlineSize: "min(100%, 28rem)" },
	content: { display: "grid", gap: space.md, justifyItems: "start" },
})

const steps = [
	{ id: "workspace", title: "Name your workspace", description: "Northwind Support" },
	{ id: "invite", title: "Invite your team", description: "Teammates see the same inbox and can take a ticket." },
	{ id: "channel", title: "Connect an email address", description: "Forward support@ to your inbox address." },
	{ id: "macros", title: "Write your first macro", optional: true },
]

const Message = UiSchema.TaggedEnum({ ClickedDone: {}, PickedStep: { id: Schema.String } })
const order = steps.map((s) => s.id)

// a helpdesk's setup checklist: the current step shows what to do right under its title
export const SetupChecklist = Html.component({
	name: "SetupChecklist",
	model: Schema.Struct({ step: Schema.String, done: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ step: "invite", done: ["workspace"] }),
	update: {
		ClickedDone: ($) => {
			const done = [...$.model.done, $.model.step]
			const next = order.find((id) => !done.includes(id)) ?? $.model.step
			return $.evolve({ done, step: next })
		},
		PickedStep: ($, { id }) => $.evolve({ step: id }),
	},
	view: (h, { step, done }) =>
		h.div.attrs(sx(styles.wrap)).children(
			Stepper(h, {
				steps,
				current: step,
				completed: done,
				orientation: "vertical",
				label: "Setup",
				onCurrentChange: (id) => Message.PickedStep({ id }),
				content: (s) =>
					h.div.attrs(sx(styles.content)).children(
						done.includes(s.id) ? null : Button(h, { size: "sm", tone: "primary" }).on("click", Message.ClickedDone()).children("Mark done"),
					),
			}),
		),
})

export const example = { title: "Vertical checklist", description: "The current step opens under its title. Finished steps stay one click away.", order: 1, uses: "button" }
