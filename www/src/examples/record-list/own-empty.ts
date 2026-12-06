import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { RecordList } from "../../../../src/RecordList.ts"
import type { Item } from "../../../../src/Property.ts"
import { EmptyState } from "../../../../src/States.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields } from "../_shared/issues.ts"

// `slots.empty` replaces the list's empty state with your own: here, a search with no matches offers
// to clear it.

const styles = stylex.create({
	frame: { blockSize: 280, inlineSize: "100%" },
})

const issues: ReadonlyArray<Item> = [
	{ id: "eng-141", prefix: "ENG-141", title: "Crash when a photo is over 20MB", values: { status: "doing" } },
	{ id: "eng-142", prefix: "ENG-142", title: "Dark mode toggle forgets its setting", values: { status: "todo" } },
]

const Message = UiSchema.TaggedEnum({ ClearedSearch: {} })

export const NoMatches = Html.component({
	name: "NoMatches",
	model: Schema.Struct({ query: Schema.String }),
	message: Message,
}).make({
	init: () => ({ query: "offline" }),
	update: { ClearedSearch: ($) => $.evolve({ query: () => "" }) },
	view: (h, { query }) =>
		h.div.attrs(sx(styles.frame)).children(
			RecordList(h, {
				props: {
					label: "Mobile app issues",
					records: issues.filter((issue) => issue.title.toLowerCase().includes(query)),
					fields: issueFields,
					columns: [{ key: "status", at: "start", iconOnly: true }],
				},
				slots: {
					empty: EmptyState(h, {
						density: "compact",
						title: `No issues match “${query}”`,
						hint: "Search by part of the title.",
						actions: [Button(h, { size: "sm" }).on("click", Message.ClearedSearch()).children("Clear search")],
					}),
				},
			}),
		),
})

export const example = {
	title: "Your own empty state",
	description: "A search with no matches, with a button that clears it.",
	order: 3,
	stage: "fill",
}
