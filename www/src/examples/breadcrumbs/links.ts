import type { Html } from "@effect/ui/html"
import { Breadcrumbs } from "../../../../src/kit/Breadcrumbs.ts"

// Steps with `href` are real links: they open in a new tab, and the router handles a plain click.
// The last step is the page itself and is never a link.
export const LinkedTrail = <M>(h: Html.H<M>) =>
	Breadcrumbs(h, {
		props: {
			label: "Settings",
			trail: [
				{ id: "settings", label: "Settings", href: "#settings" },
				{ id: "workspace", label: "Workspace", href: "#workspace" },
				{ id: "billing", label: "Billing" },
			],
		},
		onEmit: { RequestedOpen: () => undefined },
	})

export const example = {
	title: "Short trail with links",
	description: "Give a step an `href` and it renders as a link, so people can open it in a new tab.",
	order: 1,
}
