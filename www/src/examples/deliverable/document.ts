import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { DeliverableViewer } from "../../../../src/kit/Deliverable.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { memo } from "./files.ts"

export const example = {
	title: "A document",
	description: "Pages fit the width, as a reader does, with a page rail beside them.",
	order: 3,
	stage: "fill",
}

const styles = stylex.create({ frame: { width: "100%", height: 520, borderRadius: corner.card, overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line } })

export const BoardMemo = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(DeliverableViewer(h, {
		props: { id: "memo", name: "Q4-Board-Update.docx", content: memo, closable: false },
		onEmit: { RequestedClose: () => undefined, RequestedDownload: () => undefined, RequestedExpand: () => undefined },
	}))
