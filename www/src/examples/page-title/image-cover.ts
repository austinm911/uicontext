import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { PageTitle } from "../../../../src/PageTitle.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// An image cover: "Reposition" turns the cover into a slider. Drag the image, or use the arrow keys,
// then save; the app keeps `coverPosition` with the page. "Change cover" also takes a pasted image
// link, and the icon picker filters by name ("map", "rocket") and moves with the arrow keys.

const styles = stylex.create({ frame: { inlineSize: "100%", paddingBlockEnd: space.xxl } })

// a tall drawing of hills, so there's something to move; an app passes its own image address
const hills = `data:image/svg+xml,${encodeURIComponent(
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9cc3e6"/><stop offset=".6" stop-color="#f3d9b6"/><stop offset="1" stop-color="#f6c9a6"/></linearGradient></defs><rect width="1200" height="900" fill="url(#s)"/><circle cx="880" cy="300" r="70" fill="#fbe7b5"/><path d="M0 620 Q300 470 600 600 T1200 560 V900 H0Z" fill="#7fae8a"/><path d="M0 720 Q350 610 700 720 T1200 700 V900 H0Z" fill="#5d8f6c"/><path d="M0 820 Q400 760 800 830 T1200 810 V900 H0Z" fill="#3f6e52"/></svg>`,
)}`

const Message = UiSchema.TaggedEnum({
	RenamedPage: { title: Schema.String },
	PickedIcon: { icon: Schema.NullOr(Schema.String) },
	PickedCover: { cover: Schema.NullOr(Schema.String), position: Schema.optional(Schema.Number) },
})

export const TripPlan = Html.component({
	name: "TripPlan",
	model: Schema.Struct({ title: Schema.String, icon: Schema.NullOr(Schema.String), cover: Schema.NullOr(Schema.String), position: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ title: "Team offsite in the hills", icon: "🗺️", cover: hills, position: 70 }),
	update: {
		RenamedPage: ($, { title }) => $.evolve({ title }),
		PickedIcon: ($, { icon }) => $.evolve({ icon }),
		// a new cover starts centered; a reposition keeps the cover and moves it
		PickedCover: ($, { cover, position }) => $.evolve({ cover, position: position ?? 50 }),
	},
	view: (h, { title, icon, cover, position }) =>
		h.div.attrs(sx(styles.frame)).children(
			PageTitle(h, {
				props: { id: "offsite", title, icon, cover, coverPosition: position },
				onEmit: {
					RequestedTitle: ({ title }) => Message.RenamedPage({ title }),
					RequestedIcon: ({ icon }) => Message.PickedIcon({ icon }),
					RequestedCover: ({ cover, position }) => Message.PickedCover(position === undefined ? { cover } : { cover, position }),
				},
			}),
		),
})

export const example = {
	title: "An image cover",
	description: "Reposition an image cover by dragging it or with the arrow keys; `RequestedCover` brings back its `position`.",
	order: 2,
}
