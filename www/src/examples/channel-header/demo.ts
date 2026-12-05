import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ChannelHeader, ChannelTab, NotifyLevel } from "../../../../src/kit/ChannelHeader.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { ben, dana, mira } from "../_shared/chat.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 52rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

const Message = UiSchema.TaggedEnum({
	ChoseTab: { tab: ChannelTab },
	ChoseNotify: { level: NotifyLevel },
	ToggledMute: { muted: Schema.Boolean },
	JoinedCall: {},
})

// Switch tabs, set what notifies you from the ⋯ menu, and join the call going on
export const DesignCritHeader = Html.component({
	name: "DesignCritHeader",
	model: Schema.Struct({ tab: ChannelTab, notify: NotifyLevel, muted: Schema.Boolean, joined: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ tab: "messages" as const, notify: "all" as const, muted: false, joined: false }),
	update: {
		ChoseTab: ($, { tab }) => $.evolve({ tab }),
		ChoseNotify: ($, { level }) => $.evolve({ notify: level }),
		ToggledMute: ($, { muted }) => $.evolve({ muted }),
		JoinedCall: ($) => $.evolve({ joined: true }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(ChannelHeader(h, {
			props: {
				name: "design-crit",
				kind: "public",
				topic: "Post work in progress. Be kind, be specific.",
				members: { total: 14, faces: [mira, dana, ben] },
				call: { people: model.joined ? 3 : 2, joined: model.joined },
				notify: model.notify,
				muted: model.muted,
				tab: model.tab,
				files: 12,
				pins: 2,
			},
			onEmit: {
				RequestedTab: ({ tab }) => Message.ChoseTab({ tab }),
				RequestedNotify: ({ level }) => Message.ChoseNotify({ level }),
				RequestedMute: ({ muted }) => Message.ToggledMute({ muted }),
				RequestedCall: () => Message.JoinedCall(),
				RequestedMembers: () => undefined,
				RequestedCopyLink: () => undefined, RequestedSummary: () => undefined,
			},
		})),
})

export const example = { title: "Channel header" }
