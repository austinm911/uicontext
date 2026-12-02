import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Gate } from "../../../../src/kit/Gate.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)", display: "flex", flexDirection: "column", gap: space.lg } })

export const GateLayouts = Html.component({
	name: "GateLayouts",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			Gate(h, {
				key: "banner",
				props: {
					agentId: "gate-banner",
					feature: "Runs",
					kind: "limit",
					limit: { used: 20_000, limit: 20_000, unit: "tasks" },
					detail: "New runs are paused until Dec 1. Running work finishes.",
					action: { label: "Upgrade" },
					layout: "banner",
				},
				onEmit: { RequestedAction: () => undefined, RequestedSecondary: () => undefined },
			}),
			Gate(h, {
				key: "role",
				props: {
					agentId: "gate-inline",
					feature: "Publishing",
					kind: "role",
					needs: "an admin",
					layout: "inline",
				},
				onEmit: { RequestedAction: () => undefined, RequestedSecondary: () => undefined },
			}),
		),
})

export const example = {
	title: "Banner and inline",
	description: "A banner over a screen when a limit stops work; one line beside a control a role keeps from this person.",
	order: 1,
}
