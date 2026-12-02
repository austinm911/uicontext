import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RouteNav } from "../../../src/kit/RouteNav.ts"
import { Section } from "../Section.ts"

export const RouteNavSection = Html.component({ name: "RouteNavSection", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) =>
		Section(h, {
			title: "Route navigation",
			kit: "RouteNav",
			note: "Pass a decorative glyph on an item to show a mark before its label. Use style for the landmark, linkStyle for every link, currentStyle for the current link, and glyphStyle for the marks. Compose actions beside the landmark.",
			children: [RouteNav(h, {
				label: "Settings",
				current: "members",
				items: [
					{ id: "general", label: "General", href: "#general" },
					{ id: "members", label: "Members", href: "#members" },
					{ id: "billing", label: "Billing", href: "#billing" },
					{ id: "integrations", label: "Integrations", href: "#integrations" },
					{ id: "security", label: "Security", href: "#security" },
				],
			})],
		}),
})
