import { Route } from "@effect/ui"
import { createApp } from "../../../../src/app/createApp.ts"

const AppRoute = Route.union({
	Home: Route.make("/"),
	Projects: Route.make("/projects"),
	NotFound: Route.make("/*"),
})

// sign-in in front, then the page for the route inside the shell
export const app = createApp({
	routes: AppRoute,
	auth: { paths: "/api/auth" },
	title: (title) => `${title} · Field Notes`,
	page: (h, { route, me }) => {
		switch (route._tag) {
			case "Home": return h.h1.key("home").children(`Welcome back, ${me.name}`)
			case "Projects": return h.h1.key("projects").children("Projects")
			case "NotFound": return h.h1.key("missing").children("Page not found")
		}
	},
	shell: (h, { page }) => h.main.children(page),
})

// src/entry.ts
app.run()
