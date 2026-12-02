import { createApp } from "../../app/createApp.ts"
import { allow, tasks } from "./agent.ts"
import { BotConsoleApp } from "./App.ts"
import { BotConsoleRoute } from "./routes.ts"

// The browser entry: the bot console on the browser's Router, with the agent tools and the dialog a
// person answers before an agent takes a consequential step. Import this from your page's script and
// give the element a height, such as `#app { height: 100dvh }`. Sign-in is off: pass `auth` (its
// routes and words) once your backend has sessions, and every page waits behind it.
export const app = createApp({
	name: "BotConsoleRoot",
	routes: BotConsoleRoute,
	auth: false,
	agent: { allow, tasks },
	title: (title) => `${title} · Operators`,
	page: (h, { route }) => BotConsoleApp(h, { key: "app", props: { route } }),
})

app.run()
