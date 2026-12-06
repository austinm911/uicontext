import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Gallery } from "../../../../src/Gallery.ts"
import { galleryVars } from "../../../../src/gallery.stylex.ts"
import { EmptyState } from "../../../../src/States.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, space } from "../../../../src/tokens.stylex.ts"
import { accountFields, accounts } from "./accounts.ts"

// The three ways into a piece, on one gallery: a variant (compact cards), a token group (the cards'
// colors, themed on the element around it) and a slot (an empty state of its own).

const flat = stylex.createTheme(galleryVars, {
	cardBackground: color.panel,
	coverBackground: `color-mix(in srgb, ${color.accent} 10%, ${color.panel})`,
})

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const RestyledGallery = Html.component({
	name: "RestyledGallery",
	model: Schema.Struct({ hidden: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ hidden: false }),
	update: { ClickedToggle: ($) => $.evolve({ hidden: (hidden) => !hidden }) },
	view: (h, { hidden }) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.children(Button(h, { size: "sm" }).on("click", Message.ClickedToggle()).children(hidden ? "Show the accounts" : "Hide the accounts")),
			h.div.attrs(sx(flat)).children(
				Gallery(h, {
					props: {
						label: "Accounts",
						agentId: "gallery:restyled-example",
						records: hidden ? [] : accounts,
						fields: accountFields,
						view: { cover: "cover" },
						cardFields: 2,
						size: "small",
						density: "compact",
					},
					slots: { empty: EmptyState(h, { title: "Nothing to show", hint: "Show the accounts again to see the cards.", actions: [Button(h).on("click", Message.ClickedToggle()).children("Show the accounts")] }) },
				}),
			),
		),
})

export const example = {
	title: "Restyled",
	description: "A variant, a token group and a slot: compact cards, flat colors, and an empty state of its own.",
	order: 3,
	stage: "fill",
	uses: "button empty-state",
}
