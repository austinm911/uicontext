import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Calendar } from "../../../../src/Calendar.ts"
import { calendarVars } from "../../../../src/calendar.stylex.ts"
import { EmptyState } from "../../../../src/States.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, space } from "../../../../src/tokens.stylex.ts"
import { dealFields, deals } from "../_shared/deals.ts"

// The three ways into a piece, on one calendar: a variant (compact days), a token group (shorter,
// tinted days, themed on the element around it) and a slot (what an empty month says).

const tinted = stylex.createTheme(calendarVars, {
	dayHeight: "72px",
	dayBackground: `color-mix(in srgb, ${color.accent} 4%, ${color.panel})`,
})

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, inlineSize: "100%" },
	frame: { display: "flex", flexDirection: "column" },
})

const Message = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const RestyledCalendar = Html.component({
	name: "RestyledCalendar",
	model: Schema.Struct({ hidden: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ hidden: false }),
	update: { ClickedToggle: ($) => $.evolve({ hidden: (hidden) => !hidden }) },
	view: (h, { hidden }) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.children(Button(h, { size: "sm" }).on("click", Message.ClickedToggle()).children(hidden ? "Show the deals" : "Hide the deals")),
			h.div.attrs(sx(styles.frame, tinted)).children(
				Calendar(h, {
					props: {
						label: "Deals",
						agentId: "calendar:restyled-example",
						records: hidden ? [] : deals,
						fields: dealFields,
						view: { start: "close" },
						chip: ["owner"],
						month: "2026-12",
						today: "2026-12-01",
						perDay: 2,
						locale: "en-US",
						readOnly: "This example only shows its styles.",
						density: "compact",
					},
					slots: { empty: EmptyState(h, { density: "compact", title: "No deals close this month", hint: "Show the deals again to see them on their days." }) },
				}),
			),
		),
})

export const example = {
	title: "Restyled",
	description: "A variant, a token group and a slot: compact, tinted days, and what an empty month says.",
	order: 5,
	stage: "fill",
	uses: "button empty-state",
}
