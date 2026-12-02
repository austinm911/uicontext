import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Slider } from "../../../../src/Slider.ts"

const Message = UiSchema.TaggedEnum({ MovedVolume: { volume: Schema.Number } })

export const VolumeSlider = (h: Html.H<typeof Message.Type>, volume: number) =>
	Slider(h, {
		label: "Volume",
		value: volume,
		format: (n) => `${n}%`,
		onMove: (value) => Message.MovedVolume({ volume: value }),
	})
