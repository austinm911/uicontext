import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Inbox } from "../../../../src/Inbox.ts"
import { inboxVars } from "../../../../src/inbox.stylex.ts"
import { EmptyState } from "../../../../src/States.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { now, requests } from "./requests.ts"

// The three ways into a piece, on one inbox: a variant (compact rows), a token group (the open row
// and the unread dot, themed on the element around it) and a slot (an empty state of its own).

const warm = stylex.createTheme(inboxVars, {
	current: `color-mix(in srgb, ${color.warning} 14%, ${color.panel})`,
	unread: color.warning,
})

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, inlineSize: "min(100%, 40rem)" },
	frame: {
		display: "flex",
		flexDirection: "column",
		blockSize: 320,
		overflow: "hidden",
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
})

const Message = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const RestyledInbox = Html.component({
	name: "RestyledInbox",
	model: Schema.Struct({ cleared: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ cleared: false }),
	update: { ClickedToggle: ($) => $.evolve({ cleared: (cleared) => !cleared }) },
	view: (h, { cleared }) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.children(Button(h, { size: "sm" }).on("click", Message.ClickedToggle()).children(cleared ? "Show the requests" : "Hide the requests")),
			h.div.attrs(sx(styles.frame, warm)).children(
				Inbox(h, {
					props: {
						label: "Inbox",
						agentId: "inbox:restyled-example",
						items: cleared ? [] : requests,
						current: requests[0]?.id ?? null,
						now,
						tools: { read: false, done: false },
						density: "compact",
					},
					slots: { empty: EmptyState(h, { density: "compact", title: "All clear", hint: "New requests land here." }) },
				}),
			),
		),
})

export const example = {
	title: "Restyled",
	description: "A variant, a token group and a slot: compact rows, warm highlights, and an empty state of its own.",
	order: 4,
	stage: "fill",
	uses: "button empty-state",
}
