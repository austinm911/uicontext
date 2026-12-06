import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { PageTitle } from "../../../../src/PageTitle.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A page's header: hover it to change or remove the icon and the cover, and edit the title in place.
// Clear the title and "Untitled" shows in its place.

const styles = stylex.create({ frame: { inlineSize: "100%", paddingBlockEnd: space.xxl } })

const Message = UiSchema.TaggedEnum({
	EditedTitle: { title: Schema.String },
	PickedIcon: { icon: Schema.NullOr(Schema.String) },
	PickedCover: { cover: Schema.NullOr(Schema.String) },
})

export const NewPage = Html.component({
	name: "NewPage",
	model: Schema.Struct({ title: Schema.String, icon: Schema.NullOr(Schema.String), cover: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ title: "Field research", icon: "🧭", cover: "gradient:meadow" }),
	update: {
		EditedTitle: ($, { title }) => $.evolve({ title }),
		PickedIcon: ($, { icon }) => $.evolve({ icon }),
		PickedCover: ($, { cover }) => $.evolve({ cover }),
	},
	view: (h, { title, icon, cover }) =>
		h.div.attrs(sx(styles.frame)).children(
			PageTitle(h, {
				props: { id: "new-page", title, icon, cover },
				onEmit: {
					RequestedTitle: ({ title }) => Message.EditedTitle({ title }),
					RequestedIcon: ({ icon }) => Message.PickedIcon({ icon }),
					RequestedCover: ({ cover }) => Message.PickedCover({ cover }),
				},
			}),
		),
})

export const example = { title: "Icon and cover" }
