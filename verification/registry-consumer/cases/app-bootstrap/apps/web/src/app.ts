import { Route } from "@effect/ui"
import { Schema } from "effect"
import { createAppTheme } from "./ui/uicontext/components/AppTheme.ts"
import { createApp } from "./ui/uicontext/components/app/createApp.ts"
import { AppShell } from "./ui/uicontext/components/kit/AppShell.ts"

export const AppRoute = Route.union({
	Home: Route.make("/"),
	Projects: Route.make("/projects"),
	Claim: Route.make("/claim", { search: { code: Schema.optional(Schema.String) } }),
	Join: Route.make("/join/:id", { params: { id: Schema.String }, search: { code: Schema.optional(Schema.String) } }),
	NotFound: Route.make("/*"),
})

export const app = createApp({
	routes: AppRoute,
	auth: { paths: "/auth", copy: { signIn: { lede: "Sign in to the consumer workspace." } } },
	theme: createAppTheme({ accent: { light: "#0b6bcb", dark: "#5aa9ff" } }),
	title: (title) => `${title} · Consumer`,
	page: (h, { route, me }) =>
		AppRoute.match(route, {
			Home: () => h.h1.children(`Hello, ${me.name}`),
			Projects: () => h.h1.children("Projects"),
			Claim: () => h.h1.children("Claimed"),
			Join: () => h.h1.children("Joined"),
			NotFound: () => h.h1.children("Page not found"),
		}),
	shell: (h, { page }) =>
		AppShell(h, {
			props: { label: "Workspace" },
			onEmit: () => undefined,
			slots: {
				sidebar: h.nav.children(
					h.a.attr("href", AppRoute.print(AppRoute.Home())).children("Home"),
					h.a.attr("href", AppRoute.print(AppRoute.Projects())).children("Projects"),
				),
				main: page,
			},
		}),
})
