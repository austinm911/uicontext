import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { PageTitle } from "../../../../src/PageTitle.ts"
import type { Property } from "../../../../src/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A page that is a record of a database: its fields show under the title, read-only.

const styles = stylex.create({ frame: { inlineSize: "100%", paddingBlockEnd: space.xxl } })

const fields: ReadonlyArray<Property> = [
	{ key: "status", label: "Status", kind: "select", options: [{ value: "draft", label: "Draft", tone: "gray" }, { value: "review", label: "In review", tone: "orange" }] },
	{ key: "owner", label: "Owner", kind: "person", options: [{ value: "noor", label: "Noor Haddad" }] },
	{ key: "due", label: "Due", kind: "date" },
]

const Message = UiSchema.TaggedEnum({
	RenamedPage: { title: Schema.String },
	ChoseIcon: { icon: Schema.NullOr(Schema.String) },
	ChoseCover: { cover: Schema.NullOr(Schema.String) },
})

export const MeetingNotes = Html.component({
	name: "MeetingNotes",
	model: Schema.Struct({ title: Schema.String, icon: Schema.NullOr(Schema.String), cover: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ title: "Quarterly planning notes", icon: "🗓️", cover: "gradient:dusk" }),
	update: {
		RenamedPage: ($, { title }) => $.evolve({ title }),
		ChoseIcon: ($, { icon }) => $.evolve({ icon }),
		ChoseCover: ($, { cover }) => $.evolve({ cover }),
	},
	view: (h, { title, icon, cover }) =>
		h.div.attrs(sx(styles.frame)).children(
			PageTitle(h, {
				props: {
					id: "planning-notes",
					title,
					icon,
					cover,
					record: { fields, item: { id: "planning-notes", title, values: { status: "review", owner: "noor", due: "2027-03-31" } } },
				},
				onEmit: {
					RequestedTitle: ({ title }) => Message.RenamedPage({ title }),
					RequestedIcon: ({ icon }) => Message.ChoseIcon({ icon }),
					RequestedCover: ({ cover }) => Message.ChoseCover({ cover }),
				},
			}),
		),
})

export const example = {
	title: "With properties",
	description: "A page that is a database record passes `record`, and its fields show under the title.",
	order: 1,
}
