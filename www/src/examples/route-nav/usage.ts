import type { Html } from "@effect/ui/html"
import { RouteNav } from "../../../../src/kit/RouteNav.ts"

export const SettingsNav = <M>(h: Html.H<M>, current: string) =>
	RouteNav(h, {
		label: "Settings",
		current,
		items: [
			{ id: "general", label: "General", href: "/settings" },
			{ id: "members", label: "Members", href: "/settings/members" },
			{ id: "billing", label: "Billing", href: "/settings/billing" },
		],
	})
