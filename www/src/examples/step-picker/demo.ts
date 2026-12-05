import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { StepPicker } from "../../../../src/kit/StepPicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { catalog } from "../_shared/automation.ts"

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", gap: space.md, inlineSize: "min(100%, 26rem)", blockSize: 460 },
	picked: { margin: 0, fontSize: font.sm, color: color.muted },
})

const Message = UiSchema.TaggedEnum({ Picked: { app: Schema.String, event: Schema.String }, Closed: {} })

export const AddAStep = Html.component({
	name: "AddAStep",
	model: Schema.NullOr(Schema.String),
	message: Message,
}).make({
	init: () => null,
	update: {
		Picked: ($, { app, event }) => {
			const a = catalog.find((x) => x.id === app)
			return `${a?.name ?? app}: ${a?.events.find((e) => e.id === event)?.label ?? event}`
		},
		Closed: () => "Closed without choosing",
	},
	view: (h, picked) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPicker(h, {
				props: { apps: catalog, for: "action", recent: ["chat", "crm"], agentId: "step-picker-demo" },
				onEmit: { RequestedChange: ({ app, event }) => Message.Picked({ app, event }), RequestedClose: () => Message.Closed() },
			}),
			h.p.attrs({ role: "status", ...sx(styles.picked) }).children(picked === null ? "Search “send”, or open an app." : `Chose ${picked}`),
		),
})

export const example = {
	title: "Choose an action",
	description: "Search apps and what they do, browse by category, or open an app. Unavailable apps stay listed with the reason.",
	uses: "step-panel",
}
