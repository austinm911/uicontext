import type { Html } from "effect/ui/html"
import { SwatchPicker } from "../../../../src/SwatchPicker.ts"

export const Color = <M>(h: Html.H<M>, value: string | null, picked: (value: string | null) => M) =>
	SwatchPicker(h, { name: "label-color", label: "Color", value, onChange: picked, swatches: [{ value: "#2563eb", name: "Blue" }, { value: "#16a34a", name: "Green" }] })
