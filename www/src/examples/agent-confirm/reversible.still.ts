import type { Html } from "@effect/ui/html"
import { AgentConfirmPreview } from "../../../../src/agent/AgentConfirm.ts"

// The dialog this example opens, drawn at rest under its trigger.
export const ArchiveConfirmStill = <M>(h: Html.H<M>) =>
	AgentConfirmPreview(h, {
		request: {
			label: "Quiet channels",
			component: "Channels",
			action: "ClickedArchive",
			description: "Archive a channel. Its messages stay searchable, and it can be restored.",
			target: [{ name: "channel", value: "launch-2025" }],
			input: [{ name: "channel", value: "launch-2025" }],
			reversible: true,
		},
	})
