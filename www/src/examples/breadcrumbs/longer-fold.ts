import type { Html } from "@effect/ui/html"
import { Breadcrumbs } from "../../../../src/kit/Breadcrumbs.ts"

// `max` sets how many steps show before the middle folds into "…", a menu of the hidden steps.
export const WideTrail = <M>(h: Html.H<M>) =>
	Breadcrumbs(h, {
		props: {
			max: 5,
			trail: [
				{ id: "company", label: "Company", icon: "🏢" },
				{ id: "people", label: "People" },
				{ id: "hiring", label: "Hiring" },
				{ id: "roles", label: "Open roles" },
				{ id: "eng", label: "Engineering" },
				{ id: "staff-backend", label: "Staff backend engineer" },
			],
		},
		onEmit: { RequestedOpen: () => undefined },
	})

export const example = {
	title: "More steps before folding",
	description: "A wide page can show more of the trail: here the first step and the last three stay visible.",
	order: 2,
}
