import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { PageTitle } from "../../../src/kit/PageTitle.ts"
import { sx } from "../../../src/Sx.ts"

// A new page: hover the header for "Add icon" and "Add cover", and type a title over "Untitled".

const styles = stylex.create({ frame: { inlineSize: "100%", paddingBlockEnd: 24 } })

const Message = UiSchema.TaggedEnum({
	EditedTitle: { title: Schema.String },
	ChoseIcon: { icon: Schema.NullOr(Schema.String) },
	ChoseCover: { cover: Schema.NullOr(Schema.String) },
})

export const NewPage = Html.component({
	name: "NewPage",
	model: Schema.Struct({ title: Schema.String, icon: Schema.NullOr(Schema.String), cover: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ title: "", icon: null, cover: null }),
	update: {
		EditedTitle: ($, { title }) => $.evolve({ title }),
		ChoseIcon: ($, { icon }) => $.evolve({ icon }),
		ChoseCover: ($, { cover }) => $.evolve({ cover }),
	},
	view: (h, { title, icon, cover }) =>
		h.div.attrs(sx(styles.frame)).children(
			PageTitle(h, {
				props: { id: "new-page", title, icon, cover },
				onEmit: {
					RequestedTitle: ({ title }) => Message.EditedTitle({ title }),
					RequestedIcon: ({ icon }) => Message.ChoseIcon({ icon }),
					RequestedCover: ({ cover }) => Message.ChoseCover({ cover }),
				},
			}),
		),
})
