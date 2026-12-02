import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { WorkflowCanvas } from "../../../../src/kit/Canvas.ts"
import { sx } from "../../../../src/Sx.ts"
import { leadSteps } from "./steps.ts"

const styles = stylex.create({ frame: { inlineSize: "100%", minInlineSize: 0 } })

const Message = UiSchema.TaggedEnum({ ClickedEdit: {} })

export const PublishedVersion = Html.component({
	name: "PublishedVersion",
	model: Schema.Boolean,
	message: Message,
}).make({
	init: () => true,
	update: { ClickedEdit: () => false },
	view: (h, readOnly) =>
		h.div.attrs(sx(styles.frame)).children(
			WorkflowCanvas(h, {
				props: {
					id: "lead-v3",
					agentId: "canvas:lead-read-only",
					label: "New lead intake, version 3",
					steps: leadSteps.slice(0, 3).map((s, i) => ({ ...s, number: String(i + 1) })),
					can: ["add", "move", "remove", "duplicate", "disable"],
					...(readOnly ? { readOnly: { notice: { tone: "neutral" as const, text: "You’re viewing version 3, which is live." }, editLabel: "Edit workflow" } } : {}),
				},
				onEmit: {
					RequestedEdit: () => Message.ClickedEdit(),
					RequestedSelect: () => undefined,
					RequestedSelectPath: () => undefined,
					RequestedAdd: () => undefined,
					RequestedAddPath: () => undefined,
					RequestedMove: () => undefined,
					RequestedDuplicate: () => undefined,
					RequestedDisable: () => undefined,
					RequestedRemove: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "A published version",
	description: "Read-only, with no add, move or menu controls, until the person opens it for editing.",
	order: 1,
	stage: "fill",
}
