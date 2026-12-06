import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { CopyIcon } from "./Copy.ts"
import { twinPath } from "./pages.ts"

// Beside a page's title: one button that copies the page as Markdown for an AI chat. The Markdown
// twin itself is linked from the page's head, for agents.

export const PageActions = <M>(h: Html.H<M>, path: string): View.Content<M> | null =>
	twinPath(path) === undefined
		? null
		: CopyIcon(h, { key: "page", props: { value: "", page: "chat", label: "Copy this page for an AI chat", text: "Copy for AI" } })
