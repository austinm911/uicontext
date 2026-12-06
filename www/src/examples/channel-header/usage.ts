import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ChannelHeader, ChannelTab, NotifyLevel } from "../../../../src/ChannelHeader.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	PickedTab: { tab: ChannelTab },
	PickedNotify: { level: NotifyLevel },
	ToggledMute: { muted: Schema.Boolean },
	StartedCall: {},
})

export const Header = (h: Html.H<typeof Message.Type>, tab: ChannelTab, notify: NotifyLevel, muted: boolean) =>
	ChannelHeader(h, {
		props: { name: "general", kind: "public", topic: "Company-wide news.", members: { total: 58, faces: [] }, call: null, notify, muted, tab },
		onEmit: only({
			RequestedTab: ({ tab }) => Message.PickedTab({ tab }),
			RequestedNotify: ({ level }) => Message.PickedNotify({ level }),
			RequestedMute: ({ muted }) => Message.ToggledMute({ muted }),
			RequestedCall: () => Message.StartedCall(),
		}),
	})
