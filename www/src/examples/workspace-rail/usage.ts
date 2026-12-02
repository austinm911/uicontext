import type { Html } from "@effect/ui/html"
import { TabBar, WorkspaceRail } from "../../../../src/kit/WorkspaceRail.ts"

const places = [
	{ id: "home", label: "Home", href: "/", icon: "home" as const },
	{ id: "dms", label: "DMs", href: "/dms", icon: "dms" as const, count: 3 },
	{ id: "activity", label: "Activity", href: "/activity", icon: "activity" as const, unread: true },
]

// the rail on a wide screen, the same places as tabs on a phone
export const AppRail = <M>(h: Html.H<M>, current: string) => [
	WorkspaceRail(h, { label: "Northwind Labs", places, current }),
	TabBar(h, { label: "Sections", places, current }),
]
