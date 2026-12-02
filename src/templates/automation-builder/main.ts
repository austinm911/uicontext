import { createApp } from "../../app/createApp.ts"
import { allow, tasks } from "./agent.ts"
import { AutomationBuilderApp } from "./App.ts"
import { WorkflowRoute } from "./routes.ts"

// The browser entry: the workflow builder on the browser's Router, with the agent tools and the
// dialog a person answers before an agent publishes. Import this from your page's script and give
// the element a height, such as `#app { height: 100dvh }`. Sign-in is off: pass `auth` (its routes
// and words) once your backend has sessions, and every page waits behind it.
export const app = createApp({
	name: "AutomationBuilderRoot",
	routes: WorkflowRoute,
	auth: false,
	agent: { allow, tasks },
	title: (title) => `${title} · Relay`,
	page: (h, { route }) => AutomationBuilderApp(h, { key: "app", props: { route } }),
})

app.run()
