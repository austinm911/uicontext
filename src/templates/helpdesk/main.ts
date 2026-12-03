import { createApp } from "../../app/createApp.ts"
import { accountOf } from "../shared/account.ts"
import { allow, tasks } from "./agent.ts"
import { HelpdeskApp } from "./App.ts"
import { HelpdeskRoute } from "./routes.ts"

// The browser entry: the app on the browser's Router, with the agent tools, the confirmation dialog
// for consequential agent steps, and a notice while offline. Load it from your page
// (`<script type="module" src="/src/…/helpdesk/main.ts">`) and give `#app` a height, such as
// `#app { height: 100dvh }`.
//
// Sign-in: the app is open to anyone while `auth` is false. Once your backend serves the session
// routes (`/api/auth/*`), delete that line: people sign in first, and the sidebar shows who they are.

export const app = createApp({
	name: "Fernhill Support",
	routes: HelpdeskRoute,
	auth: false,
	title: (title) => `${title} · Fernhill Support`,
	// one instance for every route: the app holds the route itself
	page: (h, context) => HelpdeskApp(h, { key: "app", props: { route: context.route, account: accountOf(context) } }),
	agent: { allow, tasks },
})

app.run()
