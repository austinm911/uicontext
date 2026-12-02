import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PageTitle } from "../../../../src/kit/PageTitle.ts"

const Message = UiSchema.TaggedEnum({
	RenamedPage: { title: Schema.String },
	ChoseIcon: { icon: Schema.NullOr(Schema.String) },
	ChoseCover: { cover: Schema.NullOr(Schema.String) },
})

export const Title = (h: Html.H<typeof Message.Type>, page: { title: string; icon: string | null; cover: string | null }) =>
	PageTitle(h, {
		props: { id: "page-title", title: page.title, icon: page.icon, cover: page.cover },
		onEmit: {
			RequestedTitle: ({ title }) => Message.RenamedPage({ title }),
			RequestedIcon: ({ icon }) => Message.ChoseIcon({ icon }),
			RequestedCover: ({ cover }) => Message.ChoseCover({ cover }),
		},
	})
