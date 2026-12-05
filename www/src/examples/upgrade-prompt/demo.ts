import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Gate } from "../../../../src/Gate.ts"
import { sx } from "../../../../src/Sx.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 32rem)" } })

const Message = UiSchema.TaggedEnum({ Asked: {} })

export const WorkflowLimit = Html.component({
	name: "WorkflowLimit",
	model: Schema.Boolean,
	message: Message,
}).make({
	init: () => false,
	update: { Asked: () => true },
	view: (h, asked) =>
		h.div.attrs(sx(styles.frame)).children(
			Gate(h, {
				props: {
					agentId: "gate-workflows",
					feature: "New workflows",
					kind: "limit",
					limit: { used: 5, limit: 5, unit: "workflows" },
					needs: "the Team plan",
					detail: "Free includes 5 workflows. Team has no limit, and adds paths and version history.",
					status: asked ? "requested" : "locked",
					action: { label: "Ask an admin to upgrade" },
					secondary: { label: "Compare plans", href: "#plans" },
				},
				onEmit: only({ RequestedAction: () => Message.Asked() }),
			}),
		),
})

export const example = {
	title: "A limit reached",
	description: "Says what's used of what, what lifts it, and the next step; once asked, it says the request is waiting.",
}
