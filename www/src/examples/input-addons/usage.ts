import type { Html } from "effect/ui/html"
import { Input } from "../../../../src/FormControls.ts"
import { inAddons, InputAddons } from "../../../../src/InputAddons.ts"

export const Website = <M>(h: Html.H<M>) =>
	InputAddons(h, { start: [{ text: "https://" }] }, Input(h, { style: inAddons }).attrs({ "aria-label": "Website", placeholder: "example.com" }))
