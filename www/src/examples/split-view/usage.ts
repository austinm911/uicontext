import type { Html } from "effect/ui/html"
import { SplitView } from "../../../../src/SplitView.ts"

export const Mail = <M>(h: Html.H<M>, open: boolean, closed: M) =>
	SplitView(h, { listLabel: "Inbox", detailLabel: "Message", backLabel: "Inbox", open, onBack: closed, list: h.ul.children(), detail: h.article.children() })
