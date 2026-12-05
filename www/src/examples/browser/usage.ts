import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type BrowserTab, BrowserPanel } from "../../../../src/kit/Browser.ts"

const Message = UiSchema.TaggedEnum({ PickedTab: { tab: Schema.String }, ClosedTab: { tab: Schema.String } })

// the tabs are the app's: a press asks, and the agent's browser answers with the new tabs
export const AgentBrowser = (h: Html.H<typeof Message.Type>, tabs: ReadonlyArray<BrowserTab>, current: string) =>
	BrowserPanel(h, {
		label: "Accounts' browser",
		tabs,
		current,
		onCurrentChange: (tab) => Message.PickedTab({ tab }),
		onClose: (tab) => Message.ClosedTab({ tab }),
		children: [h.p.children("The page the agent is reading")],
	})
