import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen of the dashboard has a URL, and each opens as a tab. Build links with
// `DashboardRoute.print`, never by hand: under a base path the printed URL carries it.
export const DashboardRoute = Route.union({
	Overview: Route.make("/"),
	Customers: Route.make("/customers"),
	Customer: Route.make("/customers/:id", { params: { id: Schema.String } }),
	Billing: Route.make("/billing"),
	Search: Route.make("/search"),
	Notifications: Route.make("/notifications"),
	Docs: Route.make("/docs"),
	Settings: Route.make("/settings"),
	SettingsTab: Route.make("/settings/:tab", { params: { tab: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type DashboardRoute = typeof DashboardRoute.Type

export const billingHref = () => DashboardRoute.print(DashboardRoute.Billing())
export const customerHref = (id: string) => DashboardRoute.print(DashboardRoute.Customer({ params: { id } }))
export const settingsHref = (tab: string) => DashboardRoute.print(tab === "profile" ? DashboardRoute.Settings() : DashboardRoute.SettingsTab({ params: { tab } }))

/** The tab a route shows in: one per screen, one per account. */
export const tabOf = (route: DashboardRoute): string | null =>
	DashboardRoute.match(route, {
		Overview: () => "overview",
		Customers: () => "customers",
		Customer: (r) => `customer:${r.params.id}`,
		Billing: () => "billing",
		Search: () => "search",
		Notifications: () => "notifications",
		Docs: () => "docs",
		Settings: () => "settings",
		SettingsTab: () => "settings",
		NotFound: () => null,
	})

/** The route a tab opens. */
export const routeOfTab = (tab: string): DashboardRoute => {
	if (tab.startsWith("customer:")) return DashboardRoute.Customer({ params: { id: tab.slice("customer:".length) } })
	switch (tab) {
		case "customers": return DashboardRoute.Customers()
		case "billing": return DashboardRoute.Billing()
		case "search": return DashboardRoute.Search()
		case "notifications": return DashboardRoute.Notifications()
		case "docs": return DashboardRoute.Docs()
		case "settings": return DashboardRoute.Settings()
		default: return DashboardRoute.Overview()
	}
}
