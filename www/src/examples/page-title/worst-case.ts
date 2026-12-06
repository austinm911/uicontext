import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { PageTitle } from "../../../../src/PageTitle.ts"
import type { Property } from "../../../../src/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle, worstPeople } from "../_shared/worst-case.ts"

// A title as long as a sentence with every property stretched or empty, then read-only titles: a
// German compound with nowhere to break, Arabic with no icon or cover, and an empty title.

const styles = stylex.create({ frame: { display: "grid", gap: space.xxl, inlineSize: "100%", paddingBlockEnd: space.xxl } })

const fields: ReadonlyArray<Property> = [
	{ key: "status", label: "Status", kind: "select", options: [{ value: "waiting", label: "Waiting for the customer's legal team", tone: "orange" }] },
	{ key: "owners", label: "Owners", kind: "person", options: worstPeople },
	{ key: "due", label: "Due", kind: "date" },
	{ key: germanLabel, label: germanLabel, kind: "text" },
	{ key: "amount", label: "Amount", kind: "number" },
]

const Message = UiSchema.TaggedEnum({
	RenamedPage: { title: Schema.String },
	PickedIcon: { icon: Schema.NullOr(Schema.String) },
	PickedCover: { cover: Schema.NullOr(Schema.String) },
})

export const PageTitleWorstCase = Html.component({
	name: "PageTitleWorstCase",
	model: Schema.Struct({ title: Schema.String, icon: Schema.NullOr(Schema.String), cover: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ title: longTitle, icon: "🧾", cover: "gradient:dusk" }),
	update: {
		RenamedPage: ($, { title }) => $.evolve({ title }),
		PickedIcon: ($, { icon }) => $.evolve({ icon }),
		PickedCover: ($, { cover }) => $.evolve({ cover }),
	},
	view: (h, { title, icon, cover }) =>
		h.div.attrs(sx(styles.frame)).children(
			PageTitle(h, {
				key: "long",
				props: {
					id: "worst-long",
					title,
					icon,
					cover,
					record: {
						fields,
						item: { id: "worst-long", title, values: { status: "waiting", owners: "christopher", due: "2031-02-28", [germanLabel]: null, amount: 1_284_903_117.42 } },
					},
				},
				onEmit: {
					RequestedTitle: ({ title }) => Message.RenamedPage({ title }),
					RequestedIcon: ({ icon }) => Message.PickedIcon({ icon }),
					RequestedCover: ({ cover }) => Message.PickedCover({ cover }),
				},
			}),
			PageTitle(h, { key: "german", props: { id: "worst-german", title: germanLabel.repeat(2), icon: "⚙️", can: [] } }),
			PageTitle(h, { key: "arabic", props: { id: "worst-arabic", title: "سياسة الفوترة للشركات القابضة", can: [] } }),
			PageTitle(h, { key: "empty", props: { id: "worst-empty", title: "", can: [] } }),
		),
})

export const example = { title: "Worst case" }
