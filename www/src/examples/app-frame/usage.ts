import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { AppFrame, PageBar } from "../../../../src/kit/AppFrame.ts"

// one frame for every route: the links, which one is current, and the page under its header row
export const Frame = <M>(h: Html.H<M>, current: string, page: View.Content<M>) =>
	AppFrame(h, {
		app: { name: "Northwind", mark: "N", href: "/" },
		agentId: "app",
		sections: [{ items: [{ id: "inbox", label: "Inbox", href: "/inbox", icon: "inbox" }, { id: "projects", label: "Projects", href: "/projects", icon: "folder" }] }],
		current,
		main: [PageBar(h, { trail: [{ label: "Northwind", href: "/" }, { label: "Projects" }] }), page],
	})
