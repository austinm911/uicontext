import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ToolRules } from "../../../../src/kit/Rules.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 44rem)" },
})

export const CalendarRulesReadOnly = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ToolRules(h, {
			props: {
				agentId: "rules-calendar-read-only",
				label: "Calendar",
				description: "What the personal assistant may do with Ada's calendar.",
				rules: [
					{ id: "read", name: "Read events", mode: "allow" },
					{ id: "create", name: "Create events", mode: "allow" },
					{ id: "accept", name: "Accept invitations", mode: "ask" },
					{ id: "cancel", name: "Cancel events with other people", mode: "block", inherited: { mode: "ask", from: "Workspace" } },
				],
				can: [],
				readOnlyReason: "Only Ada can change what her assistant may do.",
			},
			onEmit: { RequestedMode: () => undefined, RequestedReset: () => undefined },
		}),
	)

export const example = {
	title: "Read-only",
	description: "Someone who can't change the rules still sees every mode, and why they can't change it.",
	order: 3,
}
