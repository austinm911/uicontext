import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { NavigationMenu } from "../../../../src/NavigationMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	bar: { inlineSize: "100%", borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
})

// a developer docs site's tabs: guides and the API reference open short lists, the page showing is marked
export const DocsTabs = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.bar)).children(
		NavigationMenu(h, {
			key: "docs",
			props: {
				label: "Docs",
				current: "#docs/webhooks",
				items: [
					{ _tag: "Link", label: "Quickstart", href: "#docs/quickstart" },
					{
						_tag: "Group",
						value: "guides",
						label: "Guides",
						links: [
							{ label: "Authentication", href: "#docs/auth" },
							{ label: "Webhooks", href: "#docs/webhooks" },
							{ label: "Pagination", href: "#docs/pagination" },
							{ label: "Errors and retries", href: "#docs/errors" },
						],
					},
					{
						_tag: "Group",
						value: "api",
						label: "API",
						columns: 2,
						links: [
							{ label: "Customers", href: "#api/customers" },
							{ label: "Invoices", href: "#api/invoices" },
							{ label: "Payments", href: "#api/payments" },
							{ label: "Refunds", href: "#api/refunds" },
							{ label: "Subscriptions", href: "#api/subscriptions" },
							{ label: "Events", href: "#api/events" },
						],
					},
					{ _tag: "Link", label: "Changelog", href: "#changelog" },
				],
			},
		}),
	)

export const example = {
	title: "Docs tabs",
	description: "Links without descriptions make a short list. `columns: 2` splits a long one.",
	order: 1,
	stage: "fill",
}
