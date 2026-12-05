import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { makeBlock } from "../../../../src/kit/Blocks.ts"
import { Editor } from "../../../../src/kit/Editor.ts"
import { sx } from "../../../../src/Sx.ts"

// A locked page: the same blocks, shown as plain elements that can be read and selected, not edited.

const styles = stylex.create({ frame: { inlineSize: "min(640px, 100%)" } })

const text = (value: string) => ({ text: value })
const blocks = [
	makeBlock("r1", "heading2", [text("On-call handbook")]),
	makeBlock("r2", "paragraph", [text("The person on call answers pages within 15 minutes, day or night.")]),
	makeBlock("r3", "numbered", [text("Acknowledge the page.")]),
	makeBlock("r4", "numbered", [text("Post in the incident channel what you see.")]),
	makeBlock("r5", "numbered", [text("Hand over at 9:00 with a written summary.")]),
	makeBlock("r7", "toggle", [text("Who to call when the database is down")], { collapsed: true }),
	makeBlock("r8", "paragraph", [text("Page the platform lead, then post the status in the incident channel.")], { indent: 1 }),
	makeBlock("r6", "callout", [text("Locked by Priya Nair. Ask an owner to change it.")], { color: "gray" }),
]

export const LockedPage = Html.component({
	name: "LockedPage",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			Editor(h, {
				props: { id: "handbook", label: "On-call handbook", blocks, readOnly: true },
				onEmit: {
					RequestedChange: () => undefined,
					RequestedChooseCommand: () => undefined,
					RequestedQueryMention: () => undefined,
					RequestedAction: () => undefined,
					RequestedOpenLink: () => undefined,
					RequestedOpenMention: () => undefined,
					RequestedOpenComment: () => undefined,
					Blurred: () => undefined,
					RequestedUpload: () => undefined,
				},
			}),
		),
})

export const example = { title: "Read-only", description: "With `readOnly`, a page shows its blocks without editing, for a locked page or a viewer.", order: 3 }
