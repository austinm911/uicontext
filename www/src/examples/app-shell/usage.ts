import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { AppShell } from "../../../../src/AppShell.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	RequestedCloseAgent: {},
	SavedSidebarWidth: { width: Schema.Number },
	ToggledSidebar: { collapsed: Schema.Boolean },
})

// the app keeps the panel open or shut, and saves the width and collapse it hears about
export const Frame = (h: Html.H<typeof Message.Type>, agentOpen: boolean, sidebarWidth: number) =>
	AppShell(h, {
		props: { label: "Workspace", panelOpen: agentOpen, panelLabel: "Agent", sidebarWidth },
		onEmit: only({
			RequestedClosePanel: () => Message.RequestedCloseAgent(),
			RequestedResizeSidebar: ({ width }) => Message.SavedSidebarWidth({ width }),
			RequestedToggleSidebar: ({ collapsed }) => Message.ToggledSidebar({ collapsed }),
		}),
		slots: {
			sidebar: h.nav.children("Inbox, Projects, Teams"),
			main: h.main.children("The page"),
			panel: h.div.children("The agent"),
		},
	})
