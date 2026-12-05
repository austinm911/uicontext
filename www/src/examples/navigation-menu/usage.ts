import type { Html } from "effect/ui/html"
import { NavigationMenu } from "../../../../src/NavigationMenu.ts"

export const Main = <M>(h: Html.H<M>, current: string) =>
	NavigationMenu(h, {
		props: {
			label: "Main",
			current,
			items: [
				{ _tag: "Link", label: "Home", href: "/" },
				{ _tag: "Group", value: "reports", label: "Reports", links: [{ label: "Revenue", href: "/reports/revenue", description: "MRR and churn" }] },
			],
		},
	})
