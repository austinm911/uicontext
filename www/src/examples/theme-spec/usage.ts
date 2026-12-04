import type { Html } from "@effect/ui/html"
import { ThemeSignature } from "../../../../src/ThemeSignature.ts"
import { ThemeSpec } from "../../../../src/ThemeSpec.ts"
import { carbon } from "../../../../src/themes.stylex.ts"
import { themeValues } from "../../../../src/themeValues.ts"

export const CarbonSheet = <M>(h: Html.H<M>) =>
	ThemeSpec(h, {
		values: themeValues.carbon,
		mode: "dark",
		theme: carbon,
		signature: ThemeSignature(h, { key: "carbon", props: { signature: "query-panel" } }),
	})
