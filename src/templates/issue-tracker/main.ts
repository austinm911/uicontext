import { createApp } from "../../app/createApp.ts"
import { accountOf } from "../shared/account.ts"
import { allow, tasks } from "./agent.ts"
import { IssueTrackerApp } from "./App.ts"
import { IssueTrackerRoute } from "./routes.ts"

// The browser entry: the app on the browser's Router, with the agent tools, the confirmation dialog
// for consequential agent steps, and a notice while offline. Load it from your page
// (`<script type="module" src="/src/…/issue-tracker/main.ts">`) and give `#app` a height, such as
// `#app { height: 100dvh }`.
//
// Sign-in: the app is open to anyone while `auth` is false. Once your backend serves the session
// routes (`/api/auth/*`), delete that line: people sign in first, and the sidebar shows who they are.

export const app = createApp({
	name: "Northstar",
	routes: IssueTrackerRoute,
	auth: false,
	title: (title) => `${title} · Northstar`,
	// one instance for every route: the app holds the route itself
	page: (h, context) => IssueTrackerApp(h, { key: "app", props: { route: context.route, account: accountOf(context) } }),
	agent: { allow, tasks },
})

app.run()
