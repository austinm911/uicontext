import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { StepPicker } from "../../../../src/kit/StepPicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { catalog } from "../_shared/automation.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 26rem)", blockSize: 420, display: "flex", flexDirection: "column" } })

export const ChooseATrigger = Html.component({
	name: "ChooseATrigger",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPicker(h, {
				props: { apps: catalog, for: "trigger", agentId: "step-picker-trigger", label: "Search triggers" },
				onEmit: { RequestedChange: () => undefined, RequestedClose: () => undefined },
			}),
		),
})

export const example = {
	title: "Choose a trigger",
	description: "For the first step, only apps with triggers are offered, and an app with one trigger picks it at once.",
	order: 1,
	uses: "step-panel",
}
