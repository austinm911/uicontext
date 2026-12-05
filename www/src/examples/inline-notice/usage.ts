import type { Html } from "effect/ui/html"
import { InlineNotice } from "../../../../src/InlineNotice.ts"

export const Saved = <M>(h: Html.H<M>, savedAt: string | null) =>
	InlineNotice(h, { tone: "success", text: savedAt === null ? "" : `Saved at ${savedAt}` })
