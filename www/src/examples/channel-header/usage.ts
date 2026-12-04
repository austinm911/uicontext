import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ChannelHeader, ChannelTab, NotifyLevel } from "../../../../src/kit/ChannelHeader.ts"

const Message = UiSchema.TaggedEnum({
	ChoseTab: { tab: ChannelTab },
	ChoseNotify: { level: NotifyLevel },
	ToggledMute: { muted: Schema.Boolean },
	StartedCall: {},
})

export const Header = (h: Html.H<typeof Message.Type>, tab: ChannelTab, notify: NotifyLevel, muted: boolean) =>
	ChannelHeader(h, {
		props: { name: "general", kind: "public", topic: "Company-wide news.", members: { total: 58, faces: [] }, call: null, notify, muted, tab },
		onEmit: {
			RequestedTab: ({ tab }) => Message.ChoseTab({ tab }),
			RequestedNotify: ({ level }) => Message.ChoseNotify({ level }),
			RequestedMute: ({ muted }) => Message.ToggledMute({ muted }),
			RequestedCall: () => Message.StartedCall(),
			RequestedMembers: () => undefined,
			RequestedCopyLink: () => undefined, RequestedSummary: () => undefined,
		},
	})
