import { Component, Mount } from "@effect/ui"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect } from "effect"
import { headerStyles } from "./header-styles.ts"
import { ui } from "./layout-styles.ts"
import { sx } from "./sx.ts"
import type { Style } from "./sx.ts"

export interface PageHeaderOptions<A, B, D> {
	/** the page's title, as its heading */
	readonly title: string
	/** a sentence under the title */
	readonly description?: string
	/** extra StyleX styles for the title */
	readonly titleStyle?: Style
	/** content beside the title, such as a status chip */
	readonly accessory?: D
	/** buttons at the end of the header */
	readonly actions?: A
	/** links above the title to the pages it sits under */
	readonly breadcrumb?: B
	/** move focus to the title when it mounts, as after navigating to the page */
	readonly focus?: boolean
}

const FocusPageTitle = Mount.make("FocusPageTitle", {}, (element: HTMLHeadingElement) =>
	Effect.sync(() => {
		element.focus({ preventScroll: true })
		return Component.noop
	}),
)

// Compose a header without pulling in collections or clipboard behavior.
export const PageHeader = <
	M,
	A extends View.Children<M> = readonly [],
	B extends View.Children<M> = readonly [],
	D extends View.Children<M> = readonly [],
>(
	h: Html.H<M>,
	options: PageHeaderOptions<A, B, D> & {
		/** a line between the title and the description, such as the record's id */
		readonly details?: View.Content<M> | undefined
	},
) => {
	const title = h.h1.attrs(sx(headerStyles.title, options.titleStyle))
	return h.header.attrs(sx(headerStyles.header)).children(
		options.breadcrumb === undefined
			? null
			: h.nav.attrs({ "aria-label": "Breadcrumb", ...sx(ui.hint) }).children(options.breadcrumb),
		h.div.attrs(sx(headerStyles.row)).children(
			h.div.attrs(sx(headerStyles.body)).children(
				h.div
					.attrs(sx(headerStyles.titleRow))
					.children(
						(options.focus === true
							? title.attr("tabindex", "-1").onMount(FocusPageTitle())
							: title
						).children(options.title),
						options.accessory,
					),
				options.details,
				options.description === undefined
					? null
					: h.p.attrs(sx(ui.hint)).children(options.description),
			),
			options.actions === undefined
				? null
				: h.div.attrs(sx(headerStyles.actions)).children(options.actions),
		),
	)
}
