import { createApp } from "../../app/createApp.ts"
import { accountOf } from "../shared/account.ts"
import { allow, tasks } from "./agent.ts"
import { AgentStudioApp } from "./App.ts"
import { StudioRoute } from "./routes.ts"

// The browser entry: the agent studio on the browser's Router, with the agent tools and the dialog a
// person answers before an agent takes a consequential step. Load it from your page and give `#app`
// a height, such as `#app { height: 100dvh }`. Sign-in is off: pass `auth` (its routes and words)
// once your backend has sessions, and every page waits behind it.
export const app = createApp({
	name: "AgentStudioRoot",
	routes: StudioRoute,
	auth: false,
	agent: { allow, tasks },
	title: (title) => `${title} · Agent studio`,
	// one instance for every route: the app holds the route itself
	page: (h, context) => AgentStudioApp(h, { key: "app", props: { route: context.route, ...(accountOf(context) === undefined ? {} : { account: accountOf(context)! }) } }),
})

app.run()
