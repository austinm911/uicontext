import { OpenTuiHost } from "@effect/ui-opentui"
import { Effect } from "effect"
import { App } from "./App.ts"

// bun run terminal: the issue list, chat and command palette in your terminal. Ctrl+C or q quits.
OpenTuiHost.run(App, {}).pipe(Effect.runPromise).then(
	() => process.exit(0),
	(error: unknown) => {
		console.error(error)
		process.exit(1)
	},
)
