import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { StepPicker } from "../../../../src/kit/StepPicker.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 26rem)" } })

export const LoadingCatalog = Html.component({
	name: "LoadingCatalog",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPicker(h, {
				props: { apps: [], for: "action", status: "loading", agentId: "step-picker-loading" },
				onEmit: { RequestedChange: () => undefined, RequestedClose: () => undefined },
			}),
		),
})

export const example = { title: "Loading", description: "Placeholder rows hold the space while the catalog loads.", order: 2 }
