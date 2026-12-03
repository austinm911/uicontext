import { createApp } from "../../app/createApp.ts"
import { applyKeptLayout } from "../../kit/AppShell.ts"
import { allow, tasks } from "./agent.ts"
import { DashboardApp } from "./App.ts"
import { DashboardRoute } from "./routes.ts"

// The browser entry: the app on the browser's Router, with the agent tools, the confirmation dialog
// for consequential agent steps, and a notice while offline. Load it from your page
// (`<script type="module" src="/src/…/dashboard/main.ts">`) and give `#app` a height, such as
// `#app { height: 100dvh }`. The frame's widths and sidebar are put back before it first paints; a
// page rendered on the server does the same with `layoutScript("saas-dashboard")` in its <head>.
//
// Sign-in: the app is open to anyone while `auth` is false. Once your backend serves the session
// routes (`/api/auth/*`), delete that line: people sign in first.

export const app = createApp({
	name: "Tallyhawk",
	routes: DashboardRoute,
	auth: false,
	title: (title) => `${title} · Tallyhawk`,
	// one instance for every route: the app holds the route, the open tabs and the picked account itself
	page: (h, context) => DashboardApp(h, { key: "app", props: { route: context.route } }),
	agent: { allow, tasks },
})

applyKeptLayout("saas-dashboard")
app.run()
