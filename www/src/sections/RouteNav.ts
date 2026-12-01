import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RouteNav } from "../../../src/kit/RouteNav.ts"
import { Section } from "../Section.ts"

export const RouteNavSection = Html.component({ name: "RouteNavSection", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => Section(h, { title: "Route navigation", kit: "RouteNav", children: [RouteNav(h, {
		label: "Navigation examples", current: "route-nav", items: [
			{ id: "app-shell", label: "App shell", href: "/docs/components/app-shell" },
			{ id: "route-nav", label: "Route navigation", href: "/docs/components/route-nav" },
			{ id: "nav", label: "Navigation tree", href: "/docs/components/nav" },
		],
	})] }),
})
