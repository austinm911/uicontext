import type { Html } from "@effect/ui/html"
import { ThemeSignature } from "../../../../src/ThemeSignature.ts"
import { ThemeSpec } from "../../../../src/ThemeSpec.ts"
import { sunburst } from "../../../../src/themes.stylex.ts"
import { themeValues } from "../../../../src/themeValues.ts"

// a whole design language on one sheet, drawn from its tokens, with its signature piece working
export const SunburstSheet = <M>(h: Html.H<M>) =>
	ThemeSpec(h, {
		values: themeValues.sunburst,
		mode: "light",
		theme: sunburst,
		signature: ThemeSignature(h, { key: "sunburst", props: { signature: themeValues.sunburst.signature } }),
	})

export const example = { title: "A design language's spec sheet" }
