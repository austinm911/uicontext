import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { ThumbnailTile } from "../../../../src/ThumbnailTile.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "100%" },
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 8rem), 1fr))", gap: space.sm, margin: 0, padding: 0, listStyle: "none" },
	count: { margin: 0, fontSize: font.sm, color: color.muted },
})

const tint = (hue: number) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(${hue} 70% 82%)"/><rect x="22" y="30" width="56" height="40" rx="6" fill="hsl(${hue} 55% 45%)"/></svg>`)}`

const logos = [
	{ id: "a", name: "Wordmark, dark.svg", hue: 220 },
	{ id: "b", name: "Wordmark, light.svg", hue: 40 },
	{ id: "c", name: "App icon 1024.png", hue: 160 },
	{ id: "d", name: "Favicon.ico", hue: 340 },
]

const Message = UiSchema.TaggedEnum({ Toggled: { id: Schema.String } })

// choosing brand assets to attach: pressing a tile toggles it, and the count says how many
export const AssetPicker = Html.component({
	name: "AssetPicker",
	model: Schema.Struct({ chosen: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ chosen: ["a"] }),
	update: { Toggled: ($, { id }) => $.evolve({ chosen: (list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.ul.attrs({ "aria-label": "Brand assets", ...sx(styles.grid) }).children(
				logos.map((l) =>
					h.li.key(l.id).children(
						ThumbnailTile(h, { name: l.name, image: { src: tint(l.hue) }, ratio: "1", fit: "contain", selected: model.chosen.includes(l.id), onPress: Message.Toggled({ id: l.id }) }),
					)),
			),
			h.p.attrs({ role: "status", ...sx(styles.count) }).children(`Chosen: ${model.chosen.length} of ${logos.length}`),
		),
})

export const example = { title: "Choosing files", description: "With `onPress` and `selected`, a tile is a toggle; `ratio` and `fit` suit square logos.", order: 1 }
