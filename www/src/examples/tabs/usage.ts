import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Tabs } from "../../../../src/kit/Tabs.ts"

const Tab = Schema.Literals(["activity", "comments"])
const Message = UiSchema.TaggedEnum({ SelectedTab: { tab: Tab } })

// `tab` lives in your Model; SelectedTab sets it
export const IssueTabs = (h: Html.H<typeof Message.Type>, tab: typeof Tab.Type) =>
	Tabs(h, {
		label: "Issue",
		value: tab,
		items: [
			{ value: "activity", label: "Activity" },
			{ value: "comments", label: "Comments" },
		],
		onSelect: (tab) => Message.SelectedTab({ tab }),
		panel: (tab) => h.p.children(tab === "activity" ? "Grace moved this to In Review." : "No comments yet."),
	})
