import type { Html } from "@effect/ui/html"
import { GlyphView } from "../../../../src/Glyph.ts"
import { color } from "../../../../src/tokens.stylex.ts"

// half done, in the in-progress color; the label is what screen readers hear
export const InProgress = <M>(h: Html.H<M>) =>
	GlyphView(h, { _tag: "Ring", color: color.caution, progress: 0.5, label: "In progress" })
