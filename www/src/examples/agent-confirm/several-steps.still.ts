import type { Html } from "@effect/ui/html"
import { AgentConfirmPreview } from "../../../../src/agent/AgentConfirm.ts"

// The first of the three steps this example asks for, drawn at rest under its trigger.
export const CloseIssuesStill = <M>(h: Html.H<M>) =>
	AgentConfirmPreview(h, {
		request: {
			label: "Stale issues in Mobile",
			component: "StaleIssues",
			action: "ClickedClose",
			description: "Close an issue as won't fix",
			target: [
				{ name: "key", value: "MOB-88" },
				{ name: "title", value: "Splash screen flickers on Android 12" },
				{ name: "closed", value: "false" },
			],
			input: [{ name: "key", value: "MOB-88" }],
			reversible: false,
			more: 2,
		},
		timeLeft: 118_000,
	})
