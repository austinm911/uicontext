import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { CopyIcon } from "./Copy.ts"
import { Icon } from "./icons.ts"
import { twinPath } from "./pages.ts"

// Beside a page's title: Copy as Markdown, and an Open in… menu that copies the page for an AI chat
// or opens its Markdown twin. The menu is a native popover: Escape and a click outside close it.

const menuId = "page-open-menu"

export const PageActions = <M>(h: Html.H<M>, path: string): View.Content<M> | null => {
	const twin = twinPath(path)
	if (twin === undefined) return null
	return h.div.attrs({ class: "page-actions", "data-copy-skip": "" }).children(
		CopyIcon(h, { key: "page", props: { value: "", page: "markdown", label: "Copy this page as Markdown", text: "Copy as Markdown" } }),
		h.button.attrs({ type: "button", class: "page-open", popovertarget: menuId }).children(
			h.span.children("Open in…"),
			Icon(h, "down", 14),
		),
		h.div.attrs({ id: menuId, popover: "auto", class: "page-open-menu", role: "group", "aria-label": "Open this page" }).children(
			CopyIcon(h, { key: "chat", props: { value: "", page: "chat", label: "Copy this page for an AI chat", text: "Copy for AI chat", className: "page-open-item" } }),
			h.a.attrs({ href: twin, target: "_blank", rel: "noopener", class: "page-open-item" }).children(
				Icon(h, "file", 15),
				h.span.children("View as Markdown"),
			),
		),
	)
}
