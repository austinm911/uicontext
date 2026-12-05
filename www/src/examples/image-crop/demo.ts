import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { CropArea, roundArea } from "../../../../src/upload/crop.ts"
import { ImageCrop } from "../../../../src/upload/ImageCrop.ts"
import { landscape } from "../_shared/uploads.ts"

export const example = {
	title: "A cover image",
	description: "Drag to move, scroll or pinch to zoom, or Tab in and use the arrow keys, + and −. The area to keep is in the picture's own pixels, ready for the server.",
	order: 1,
	uses: "segmented-control",
}

const shapes = [
	{ value: "16:9", label: "Cover" },
	{ value: "1:1", label: "Square" },
	{ value: "circle", label: "Circle" },
] as const

const Message = UiSchema.TaggedEnum({
	RequestedCoverCrop: { area: CropArea },
	PickedShape: { shape: Schema.String },
})

const styles = stylex.create({
	panel: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
	readout: { margin: 0, color: color.muted, fontSize: font.sm, fontVariantNumeric: "tabular-nums" },
})

const size = { width: 1600, height: 900 }

export const CoverImage = Html.component({
	name: "CoverImage",
	model: Schema.Struct({ area: Schema.NullOr(CropArea), shape: Schema.String }),
	message: Message,
}).make({
	init: () => ({ area: null, shape: "16:9" }),
	update: {
		RequestedCoverCrop: ($, { area }) => $.evolve({ area }),
		// a new frame starts centered again
		PickedShape: ($, { shape }) => $.evolve({ shape, area: null }),
	},
	view: (h, model) => {
		const kept = model.area === null ? null : roundArea(size, model.area)
		return h.div.attrs(sx(styles.panel)).children(
			SegmentedControl(h, {
				label: "Frame",
				value: model.shape,
				options: shapes.map((s) => ({ value: s.value, label: s.label })),
				onChange: (shape) => Message.PickedShape({ shape }),
			}),
			ImageCrop(h, {
				key: model.shape,
				props: {
					src: landscape,
					label: "Cover image",
					value: model.area,
					aspect: model.shape === "16:9" ? 16 / 9 : 1,
					shape: model.shape === "circle" ? "circle" : "rect",
				},
				onEmit: { RequestedCrop: ({ area }) => Message.RequestedCoverCrop({ area }) },
			}),
			h.p.attrs({ ...sx(styles.readout) }).children(
				kept === null ? "Loading…" : `Keeps ${kept.width} × ${kept.height} px from (${kept.x}, ${kept.y})`,
			),
		)
	},
})
